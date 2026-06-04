import { NextResponse } from "next/server";
import { assertSpecLocked, upsertGaps, appendAudit, SpecNotLockedError } from "@/lib/db/queries";
import { validateGapInputs } from "@/lib/schemas/gaps";

export const runtime = "nodejs";

/**
 * POST { runId, answers, na, status?, updatedBy? } — persist the gap-elicitation
 * inputs (wizard step 3). Gaps are skippable and never gate progress, but they live
 * DOWNSTREAM of the locked spec, so assertSpecLocked runs first. status='submitted'
 * only records that the SME reviewed the checklist before moving on.
 */
export async function POST(req: Request) {
  let runId = "";
  let raw: unknown = null;
  let status: "draft" | "submitted" = "draft";
  let updatedBy: string | null = null;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      answers?: unknown;
      na?: unknown;
      status?: unknown;
      updatedBy?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    raw = { answers: body.answers, na: body.na };
    status = body.status === "submitted" ? "submitted" : "draft";
    updatedBy = typeof body.updatedBy === "string" && body.updatedBy.trim() ? body.updatedBy.trim() : null;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, answers, na }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  // The spec must be locked before any downstream step persists data for the run.
  try {
    await assertSpecLocked(runId);
  } catch (e) {
    if (e instanceof SpecNotLockedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  const { answers, na } = validateGapInputs(raw);
  await upsertGaps(runId, { answers, na, status, updatedBy });
  await appendAudit(runId, {
    actor: updatedBy ?? "user",
    action: "save_gaps",
    target: "GapInputs",
    detail: {
      answered: Object.keys(answers).length,
      na: Object.keys(na).length,
      status,
    },
  });

  return NextResponse.json({ ok: true, status });
}
