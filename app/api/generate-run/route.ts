import { NextResponse } from "next/server";
import { assertSpecLocked, getDocuments, SpecNotLockedError } from "@/lib/db/queries";
import { generateAndPersistDoc, GENERATED } from "@/lib/agents/generateRun";
import type { GeneratedDocId } from "@/lib/schemas/document";

export const runtime = "nodejs";
// Drafting the whole Core-6 set sequentially (each an LLM call) can run for minutes.
export const maxDuration = 300;

/**
 * POST { runId } — BACKEND ORCHESTRATION. Generate the entire Core-6 document set in the
 * rulebook's dependency order (URS→IQ→OQ→PQ→RTM→VSR), persisting + auditing each on the
 * server. The client triggers this once and then renders DB truth via /api/run-state — no
 * generation logic lives in the browser.
 *
 * Idempotent & resumable: only fills documents that don't yet exist, so it is safe to call
 * repeatedly. If a serverless invocation times out mid-run, the client re-invokes and it
 * continues from where the DB left off. Stops at the first generation error and reports it.
 */
export async function POST(req: Request) {
  let runId = "";
  try {
    const body = (await req.json()) as { runId?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  // Golden rule #2: nothing generates until the spec is locked.
  try {
    await assertSpecLocked(runId);
  } catch (e) {
    if (e instanceof SpecNotLockedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  const present = new Set((await getDocuments(runId)).map((d) => d.docId));
  const generated: GeneratedDocId[] = [];

  for (const docId of GENERATED) {
    if (present.has(docId)) continue;
    try {
      await generateAndPersistDoc(runId, docId);
      generated.push(docId);
      present.add(docId);
    } catch (e) {
      // A failed doc blocks every downstream doc (DAG); stop and report which one.
      const remaining = GENERATED.filter((d) => !present.has(d));
      return NextResponse.json({
        ok: true,
        complete: false,
        generated,
        remaining,
        error: { docId, message: (e as Error).message },
      });
    }
  }

  const remaining = GENERATED.filter((d) => !present.has(d));
  return NextResponse.json({
    ok: true,
    complete: remaining.length === 0,
    generated,
    remaining,
  });
}
