import { NextResponse } from "next/server";
import {
  assertSpecLocked,
  assertPrereqsGenerated,
  getDocument,
  getDocuments,
  upsertDocument,
  appendAudit,
  getRun,
  getGaps,
  replaceEmittedIds,
  replaceTraceabilityLinks,
  SpecNotLockedError,
  PrereqNotGeneratedError,
} from "@/lib/db/queries";
import { loadRulebook } from "@/lib/agents/rulebook";
import { buildDag, prerequisitesFor } from "@/lib/workflow/dag";
import {
  generateDocumentDraft,
  type DraftContext,
  type DraftMeta,
} from "@/lib/agents/drafter";
import { deriveRtm } from "@/lib/agents/rtm";
import { extractEmittedIds, deriveTraceabilityLinks } from "@/lib/agents/persistArtifacts";
import {
  isGeneratedDocId,
  type GeneratedDocId,
  type DocumentContent,
  type GeneratedDocument,
} from "@/lib/schemas/document";
import type { UrsDocument } from "@/lib/schemas/urs";
import type { QualificationProtocol } from "@/lib/schemas/testScript";
import type { RtmDocument } from "@/lib/schemas/rtm";

export const runtime = "nodejs";

// Every document the pipeline can generate; used to filter the DAG prereq set to the
// docs this route actually produces (so e.g. VSR's prereqs — incl. the RTM — are checked).
const GENERATED: GeneratedDocId[] = ["urs", "iq", "oq", "pq", "rtm", "vsr"];

/** Audit roll-up count, per document kind. */
function itemCount(c: DocumentContent): number {
  if (c.kind === "urs") return c.requirements.length;
  if (c.kind === "rtm") return c.rows.length;
  if (c.kind === "vsr") return c.outstanding_items.length;
  return c.test_cases.length; // protocol
}

/**
 * POST { runId, docId } — generate ONE document (M4). Enforces, in order:
 *   1. spec is locked (golden rule #2 — assertSpecLocked is the first DB call),
 *   2. the document's DAG prerequisites are already generated (golden rule #5),
 * then drafts with MODEL_DRAFT, persists, and audits. Idempotent: a doc already
 * generated is returned as-is (the workspace drives the URS→IQ→OQ→PQ sequence).
 */
export async function POST(req: Request) {
  let runId = "";
  let docId: GeneratedDocId | null = null;
  try {
    const body = (await req.json()) as { runId?: unknown; docId?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    if (isGeneratedDocId(body.docId)) docId = body.docId;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, docId }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  if (!docId) {
    return NextResponse.json(
      { error: `docId must be one of ${GENERATED.join(", ")}` },
      { status: 400 },
    );
  }

  // Golden rule #2: nothing generates until the SME has locked the spec.
  let spec;
  try {
    spec = await assertSpecLocked(runId);
  } catch (e) {
    if (e instanceof SpecNotLockedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  // Idempotent: return the existing draft if we already have it.
  const existing = await getDocument(runId, docId);
  if (existing) {
    return NextResponse.json({
      ok: true,
      docId,
      content: existing.content,
      fieldEditability: existing.fieldEditability,
      source: existing.source,
      cached: true,
    });
  }

  // Golden rule #5/#1: the rulebook DAG decides order; refuse until prereqs exist.
  const run = await getRun(runId);
  const rulebook = await loadRulebook();
  const activity =
    rulebook.activities.find((a) => a.key === run?.activity_key) ?? rulebook.activities[0];
  const dag = buildDag(activity.documents);
  const prereqs = prerequisitesFor(dag, docId).filter((p): p is GeneratedDocId =>
    GENERATED.includes(p as GeneratedDocId),
  );
  try {
    await assertPrereqsGenerated(runId, docId, prereqs);
  } catch (e) {
    if (e instanceof PrereqNotGeneratedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  // Load the upstream documents (prereqs are guaranteed present by the gate above).
  const gapsRow = await getGaps(runId);
  const docs = await getDocuments(runId);
  const contentOf = (id: GeneratedDocId): DocumentContent | undefined =>
    docs.find((d) => d.docId === id)?.content;

  let draft: GeneratedDocument;
  let meta: DraftMeta | null = null;
  if (docId === "rtm") {
    // Golden rule #4: the RTM is DERIVED in code from URS + IQ/OQ/PQ, never drafted.
    draft = deriveRtm(
      contentOf("urs") as unknown as UrsDocument,
      contentOf("iq") as unknown as QualificationProtocol,
      contentOf("oq") as unknown as QualificationProtocol,
      contentOf("pq") as unknown as QualificationProtocol,
    );
  } else {
    const upstream: DraftContext["upstream"] = {};
    for (const d of docs) {
      if (d.content.kind === "urs") upstream.urs = d.content as unknown as UrsDocument;
      else if (d.docId === "iq") upstream.iq = d.content as unknown as QualificationProtocol;
      else if (d.docId === "oq") upstream.oq = d.content as unknown as QualificationProtocol;
      else if (d.docId === "pq") upstream.pq = d.content as unknown as QualificationProtocol;
      else if (d.content.kind === "rtm") upstream.rtm = d.content as unknown as RtmDocument;
    }
    const ctx: DraftContext = {
      spec: spec.spec,
      sourceRefs: spec.source_refs,
      gaps: { answers: gapsRow?.answers ?? {}, na: gapsRow?.na ?? {} },
      upstream,
    };
    const result = await generateDocumentDraft(docId, ctx);
    draft = result;
    meta = result.meta;
  }
  const template = activity.documents.find((d) => d.id === docId)?.template ?? `${docId.toUpperCase()}_V1`;

  await upsertDocument(runId, {
    docId,
    template,
    content: draft.content,
    fieldEditability: draft.fieldEditability,
    source: draft.source,
    generatedBy: "agent",
  });

  // Normalized persistence (M7): index the document's emitted IDs, and — for the derived
  // RTM — explode its rows into queryable traceability links.
  await replaceEmittedIds(runId, docId, extractEmittedIds(draft.content));
  if (draft.content.kind === "rtm") {
    await replaceTraceabilityLinks(runId, deriveTraceabilityLinks(draft.content));
  }

  // Provenance captured for the audit log (inputs / sources / output / timestamp).
  const brochurePages = [
    ...new Set(spec.source_refs.map((r) => r.page).filter((p) => p != null)),
  ];
  await appendAudit(runId, {
    actor: "agent",
    action: "generate_document",
    target: docId,
    detail: {
      model: docId === "rtm" ? "derived (no LLM)" : meta?.model,
      source: draft.source,
      template,
      items: itemCount(draft.content),
      promptChars: meta?.promptChars ?? 0,
      sources: { brochurePages, upstream: prereqs },
      generatedAt: new Date().toISOString(),
    },
  });

  return NextResponse.json({
    ok: true,
    docId,
    content: draft.content,
    fieldEditability: draft.fieldEditability,
    source: draft.source,
    cached: false,
  });
}
