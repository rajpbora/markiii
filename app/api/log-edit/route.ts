import { NextResponse } from "next/server";
import {
  getRun,
  updateWorkflowState,
  appendAudit,
} from "@/lib/db/queries";
import { setStatus } from "@/lib/workflow/stateMachine";
import { isGeneratedDocId } from "@/lib/schemas/document";

export const runtime = "nodejs";

// Audit an edit to a form-view field (CLAUDE.md golden rule #11: every edit appends to
// the audit log — who / what / when). Edits never gate progress; on the first edit of an
// Active document we also nudge it Active→InProgress so the rail reflects that the SME has
// started working it. Field VALUES are demo-local (kept in the client) — what's durable is
// the audit trail and the workflow status, which is all the signature gate needs.

export async function POST(req: Request) {
  let runId = "";
  let docId = "";
  let field = "";
  let signer: { name: string; role: string } | null = null;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      docId?: unknown;
      field?: unknown;
      signer?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    docId = typeof body.docId === "string" ? body.docId : "";
    field = typeof body.field === "string" ? body.field : "";
    const s = body.signer as { name?: unknown; role?: unknown } | undefined;
    if (s && typeof s.name === "string" && typeof s.role === "string") {
      signer = { name: s.name, role: s.role };
    }
  } catch {
    return NextResponse.json(
      { error: "Expected JSON body { runId, docId, field }" },
      { status: 400 },
    );
  }
  if (!runId || !isGeneratedDocId(docId)) {
    return NextResponse.json({ error: "Missing runId or valid docId" }, { status: 400 });
  }

  const actor = signer ? `${signer.name} — ${signer.role}` : "SME";
  await appendAudit(runId, {
    actor,
    action: "edit_field",
    target: docId,
    detail: { field: field || "(field)" },
  });

  // Bump Active → InProgress once editing begins (idempotent: no-op if already past Active).
  let state = null;
  const run = await getRun(runId);
  if (run?.workflow_state && run.workflow_state.docs[docId]?.status === "Active") {
    state = setStatus(run.workflow_state, docId, "InProgress");
    await updateWorkflowState(runId, state);
  }

  return NextResponse.json({ ok: true, state });
}
