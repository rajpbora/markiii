import { NextResponse } from "next/server";
import {
  assertSpecLocked,
  getDocument,
  getComplianceReview,
  upsertComplianceReview,
  appendAudit,
  getRun,
  getQualificationProfile,
  SpecNotLockedError,
} from "@/lib/db/queries";
import { reviewDocument, type ReviewContext } from "@/lib/agents/reviewer";
import { isSejongEquipment } from "@/lib/agents/sejongDemo";
import { isGeneratedDocId, type GeneratedDocId } from "@/lib/schemas/document";
import type { RtmCoverage, RtmDocument } from "@/lib/schemas/rtm";

export const runtime = "nodejs";

/**
 * POST { runId, docId } — run the compliance review for ONE generated document (M7).
 * Enforces, in order:
 *   1. spec is locked (golden rule #2 — assertSpecLocked is the first DB call),
 *   2. the document has been generated (else there is nothing to review → 409).
 * Then reviews with MODEL_FAST, persists, and audits (inputs/source/output/timestamp).
 * Idempotent: a doc already reviewed is returned as-is. The review NEVER gates signing.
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
      { error: "docId must be one of urs, iq, oq, pq, rtm, vsr" },
      { status: 400 },
    );
  }

  // Golden rule #2: nothing happens until the SME has locked the spec.
  try {
    await assertSpecLocked(runId);
  } catch (e) {
    if (e instanceof SpecNotLockedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  // The document must exist before it can be reviewed.
  const doc = await getDocument(runId, docId);
  if (!doc) {
    return NextResponse.json(
      { error: `Cannot review "${docId}": it has not been generated yet.` },
      { status: 409 },
    );
  }

  // Idempotent: return any stored review.
  const existing = await getComplianceReview(runId, docId);
  if (existing) {
    return NextResponse.json({ ok: true, docId, review: existing.review, cached: true });
  }

  // RTM coverage grounds the RTM and VSR reviews — pull it from the stored RTM if present.
  let coverage: RtmCoverage | undefined;
  if (docId === "rtm" && doc.content.kind === "rtm") {
    coverage = (doc.content as unknown as RtmDocument).coverage;
  } else if (docId === "vsr") {
    const rtm = await getDocument(runId, "rtm");
    if (rtm?.content.kind === "rtm") coverage = (rtm.content as unknown as RtmDocument).coverage;
  }

  // Sejong demo only: allow the committed review fixtures. Other equipment is live-only.
  const run = await getRun(runId);
  const profile = await getQualificationProfile(runId);
  const allowFixture = isSejongEquipment(run?.equipment_label, profile?.equipment_type);

  const ctx: ReviewContext = { docId, content: doc.content, coverage, allowFixture };
  const { review, source, model } = await reviewDocument(ctx);

  await upsertComplianceReview(runId, {
    docId,
    review,
    source,
    reviewedBy: "agent",
  });
  await appendAudit(runId, {
    actor: "agent",
    action: "review_compliance",
    target: docId,
    detail: {
      model,
      source,
      summary: review.summary,
      notesLen: review.regulatory_notes.length,
      reviewedAt: new Date().toISOString(),
    },
  });

  return NextResponse.json({ ok: true, docId, review, cached: false });
}
