import {
  assertSpecLocked,
  assertPrereqsGenerated,
  getDocument,
  getDocuments,
  upsertDocument,
  appendAudit,
  getRun,
  getGaps,
  getQualificationProfile,
  replaceEmittedIds,
  replaceTraceabilityLinks,
} from "@/lib/db/queries";
import { loadRulebook } from "@/lib/agents/rulebook";
import { buildDag, prerequisitesFor } from "@/lib/workflow/dag";
import {
  generateDocumentDraft,
  type DraftContext,
  type DraftMeta,
} from "@/lib/agents/drafter";
import { deriveRtm } from "@/lib/agents/rtm";
import { isSejongEquipment } from "@/lib/agents/sejongDemo";
import { extractEmittedIds, deriveTraceabilityLinks } from "@/lib/agents/persistArtifacts";
import {
  GENERATED_DOC_ORDER,
  type GeneratedDocId,
  type DocumentContent,
  type GeneratedDocument,
} from "@/lib/schemas/document";
import type { UrsDocument } from "@/lib/schemas/urs";
import type { QualificationProtocol } from "@/lib/schemas/testScript";
import type { RtmDocument } from "@/lib/schemas/rtm";

// Server-side document generation, shared by:
//   • POST /api/generate-document — generate ONE doc (back-compat, single-doc callers),
//   • POST /api/generate-run      — orchestrate the WHOLE Core-6 set in DAG order.
//
// All of the WORK lives here (LLM draft / RTM derive → persist → index IDs → audit),
// so the client never owns generation. The golden rules are enforced in place:
//   #2 spec must be locked, #5/#1 the rulebook DAG decides order, #4 the RTM is DERIVED.

/** The documents this pipeline can produce (matches the rulebook Core-6, in order). */
export const GENERATED: GeneratedDocId[] = GENERATED_DOC_ORDER;

export interface GeneratedDocResult {
  docId: GeneratedDocId;
  content: DocumentContent;
  fieldEditability: GeneratedDocument["fieldEditability"];
  source: "live" | "fixture" | null;
  /** true when the doc already existed (idempotent no-op), false when freshly drafted. */
  cached: boolean;
}

/** Audit roll-up count, per document kind. */
function itemCount(c: DocumentContent): number {
  if (c.kind === "urs") return c.requirements.length;
  if (c.kind === "rtm") return c.rows.length;
  if (c.kind === "vsr") return c.outstanding_items.length;
  return c.test_cases.length; // protocol
}

/**
 * Generate (or return the cached) ONE document, persist it, index its emitted IDs and —
 * for the derived RTM — its traceability links, then append the audit entry. Idempotent:
 * an already-generated doc is returned untouched. Throws `SpecNotLockedError` (spec gate)
 * or `PrereqNotGeneratedError` (DAG gate) — callers map those to 409.
 */
export async function generateAndPersistDoc(
  runId: string,
  docId: GeneratedDocId,
): Promise<GeneratedDocResult> {
  // Golden rule #2: nothing generates until the SME has locked the spec.
  const spec = await assertSpecLocked(runId);

  // Idempotent: return the existing draft if we already have it.
  const existing = await getDocument(runId, docId);
  if (existing) {
    return {
      docId,
      content: existing.content,
      fieldEditability: existing.fieldEditability,
      source: existing.source,
      cached: true,
    };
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
  await assertPrereqsGenerated(runId, docId, prereqs);

  // Load the upstream documents (prereqs are guaranteed present by the gate above).
  const gapsRow = await getGaps(runId);
  const profile = (await getQualificationProfile(runId)) ?? undefined;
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
      profile,
      // Sejong demo only: allow the committed offline fixtures. Other equipment must
      // be drafted live — never backfilled with tablet-press fixture content.
      allowFixture: isSejongEquipment(run?.equipment_label, profile?.equipment_type),
    };
    const result = await generateDocumentDraft(docId, ctx);
    draft = result;
    meta = result.meta;
  }
  const template =
    activity.documents.find((d) => d.id === docId)?.template ?? `${docId.toUpperCase()}_V1`;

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

  return {
    docId,
    content: draft.content,
    fieldEditability: draft.fieldEditability,
    source: draft.source,
    cached: false,
  };
}
