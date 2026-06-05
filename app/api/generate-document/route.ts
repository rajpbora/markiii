import { NextResponse } from "next/server";
import { SpecNotLockedError, PrereqNotGeneratedError } from "@/lib/db/queries";
import { generateAndPersistDoc, GENERATED } from "@/lib/agents/generateRun";
import { isGeneratedDocId, type GeneratedDocId } from "@/lib/schemas/document";

export const runtime = "nodejs";
// A single LLM draft (esp. IQ/OQ/PQ test scripts) can run for a while.
export const maxDuration = 120;

/**
 * POST { runId, docId } — generate ONE document (M4). The work (spec-lock gate, DAG
 * prerequisite gate, draft/derive, persist, index IDs, audit) lives in the shared
 * server-side helper `generateAndPersistDoc`; this route is a thin HTTP wrapper.
 * Idempotent: a doc already generated is returned as-is.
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

  try {
    const result = await generateAndPersistDoc(runId, docId);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    // The spec-lock gate (#2) and the DAG prerequisite gate (#5) are caller errors → 409.
    if (e instanceof SpecNotLockedError || e instanceof PrereqNotGeneratedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }
}
