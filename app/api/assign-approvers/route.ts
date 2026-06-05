import { NextResponse } from "next/server";
import {
  getRun,
  getOrgUsers,
  assignApprovers as assignApproversDb,
  getDocumentApprovers,
  updateWorkflowState,
  appendAudit,
} from "@/lib/db/queries";
import {
  assignApprovers as assignApproversState,
  type RequiredApprover,
} from "@/lib/workflow/stateMachine";
import { isGeneratedDocId } from "@/lib/schemas/document";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// POST { runId, docId, approverIds: string[] } — assign the approvers who must sign
// a document (parallel, all-must-sign). Keeps the DB (document_approvers) and the
// workflow_state.docs[docId].requiredApprovers in sync — the state machine reads the
// latter to enforce the signature gate, the table powers the in-app "awaiting me" inbox.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let runId = "";
  let docId = "";
  let approverIds: string[] = [];
  try {
    const body = (await req.json()) as { runId?: unknown; docId?: unknown; approverIds?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    docId = typeof body.docId === "string" ? body.docId : "";
    if (Array.isArray(body.approverIds)) {
      approverIds = body.approverIds.filter((x): x is string => typeof x === "string");
    }
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, docId, approverIds }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  if (!isGeneratedDocId(docId)) {
    return NextResponse.json({ error: `Unknown docId "${docId}"` }, { status: 400 });
  }
  if (approverIds.length === 0) {
    return NextResponse.json({ error: "At least one approver is required" }, { status: 400 });
  }

  const run = await getRun(runId);
  if (!run || !run.workflow_state) {
    return NextResponse.json({ error: "Run not found or not initialized" }, { status: 404 });
  }

  // Resolve approver profiles (name + role) for the RequiredApprover records.
  const orgUsers = await getOrgUsers();
  const byId = new Map(orgUsers.map((u) => [u.id, u]));
  const approvers: RequiredApprover[] = [];
  for (const id of approverIds) {
    const u = byId.get(id);
    if (!u) continue;
    approvers.push({ userId: u.id, name: u.full_name || "Unknown", role: u.role });
  }
  if (approvers.length === 0) {
    return NextResponse.json({ error: "No valid approvers resolved" }, { status: 400 });
  }

  // DB assignment (inbox/source of who must sign) + state assignment (the gate).
  await assignApproversDb(
    runId,
    docId,
    approvers.map((a) => ({ userId: a.userId, name: a.name, role: a.role })),
    user.userId,
  );
  const nextState = assignApproversState(run.workflow_state, docId, approvers);
  await updateWorkflowState(runId, nextState);

  await appendAudit(runId, {
    actor: `${user.fullName || user.email} — ${user.role}`,
    action: "assign_approvers",
    target: docId,
    detail: { approvers: approvers.map((a) => ({ userId: a.userId, name: a.name, role: a.role })) },
  });

  const rows = await getDocumentApprovers(runId, docId);
  return NextResponse.json({ ok: true, docId, approvers: rows, state: nextState });
}
