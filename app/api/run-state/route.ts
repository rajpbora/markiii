import { NextResponse } from "next/server";
import { getRun, getDocuments, getAuditLog } from "@/lib/db/queries";
import { isGeneratedDocId } from "@/lib/schemas/document";
import { GENERATED } from "@/lib/agents/generateRun";

export const runtime = "nodejs";

/**
 * GET ?runId=… — DB TRUTH for the workspace. Returns the generated documents, the live
 * workflow state, and the audit trail straight from Supabase, so the client renders
 * persisted state (refresh-safe, Strict-Mode-safe) instead of in-memory fetch results.
 * The client polls this while /api/generate-run fills the set on the backend.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const runId = url.searchParams.get("runId") ?? "";
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  const run = await getRun(runId);
  if (!run) return NextResponse.json({ error: "Unknown run" }, { status: 404 });

  const generated = await getDocuments(runId);
  const documents = generated
    .filter((d) => isGeneratedDocId(d.docId))
    .map((d) => ({
      docId: d.docId,
      content: d.content,
      fieldEditability: d.fieldEditability,
      source: d.source,
    }));

  const audit = (await getAuditLog(runId)).map((r) => ({
    id: r.id,
    actor: r.actor,
    action: r.action,
    target: r.target,
    detail: r.detail,
    ts: r.createdAt,
  }));

  const present = new Set(documents.map((d) => d.docId));
  const complete = GENERATED.every((d) => present.has(d));

  return NextResponse.json({
    ok: true,
    documents,
    workflowState: run.workflow_state,
    audit,
    complete,
  });
}
