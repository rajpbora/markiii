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
  SpecNotLockedError,
  PrereqNotGeneratedError,
} from "@/lib/db/queries";
import { loadRulebook } from "@/lib/agents/rulebook";
import { buildDag, prerequisitesFor } from "@/lib/workflow/dag";
import { generateDocumentDraft, type DraftContext } from "@/lib/agents/drafter";
import { isGeneratedDocId, type GeneratedDocId } from "@/lib/schemas/document";
import type { UrsDocument } from "@/lib/schemas/urs";
import type { QualificationProtocol } from "@/lib/schemas/testScript";

export const runtime = "nodejs";

const DRAFTABLE: GeneratedDocId[] = ["urs", "iq", "oq", "pq"];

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
      { error: `docId must be one of ${DRAFTABLE.join(", ")}` },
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
    DRAFTABLE.includes(p as GeneratedDocId),
  );
  try {
    await assertPrereqsGenerated(runId, docId, prereqs);
  } catch (e) {
    if (e instanceof PrereqNotGeneratedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  // Build the drafting context: locked spec + gaps + upstream documents.
  const gapsRow = await getGaps(runId);
  const docs = await getDocuments(runId);
  const upstream: DraftContext["upstream"] = {};
  for (const d of docs) {
    if (d.content.kind === "urs") upstream.urs = d.content as unknown as UrsDocument;
    else if (d.docId === "iq") upstream.iq = d.content as unknown as QualificationProtocol;
    else if (d.docId === "oq") upstream.oq = d.content as unknown as QualificationProtocol;
  }

  const ctx: DraftContext = {
    spec: spec.spec,
    sourceRefs: spec.source_refs,
    gaps: { answers: gapsRow?.answers ?? {}, na: gapsRow?.na ?? {} },
    upstream,
  };

  const draft = await generateDocumentDraft(docId, ctx);
  const template = activity.documents.find((d) => d.id === docId)?.template ?? `${docId.toUpperCase()}_V1`;

  await upsertDocument(runId, {
    docId,
    template,
    content: draft.content,
    fieldEditability: draft.fieldEditability,
    source: draft.source,
    generatedBy: "agent",
  });
  await appendAudit(runId, {
    actor: "agent",
    action: "generate_document",
    target: docId,
    detail: {
      source: draft.source,
      template,
      items:
        draft.content.kind === "urs"
          ? draft.content.requirements.length
          : draft.content.test_cases.length,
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
