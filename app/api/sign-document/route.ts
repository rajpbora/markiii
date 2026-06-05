import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  getRun,
  getDocument,
  updateWorkflowState,
  appendAudit,
  insertSignature,
  getDocumentApprovers,
  recordApproverSignature,
} from "@/lib/db/queries";
import { loadRulebook } from "@/lib/agents/rulebook";
import { buildDag } from "@/lib/workflow/dag";
import { sign, type Signer, type DocStatus } from "@/lib/workflow/stateMachine";
import { isGeneratedDocId } from "@/lib/schemas/document";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// THE SIGNATURE GATE (CLAUDE.md golden rule #10), now MULTI-APPROVER.
// POST { runId, docId } — the signer is the authenticated user (we never trust a
// free-text signer from the body). A document requires N assigned approvers; each
// signature is recorded, and the doc flips to Signed — activating its DAG dependents
// (the DocuSign unlock) — only once EVERY assigned approver has signed (parallel,
// all-must-sign). The state machine is the single authority for unlocking.
//
// The demo enforces ONLY the signature gate — fields may be blank/dummy.

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const signer: Signer = { userId: user.userId, name: user.fullName || user.email || "Unknown", role: user.role };

  let runId = "";
  let docId = "";
  try {
    const body = (await req.json()) as { runId?: unknown; docId?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    docId = typeof body.docId === "string" ? body.docId : "";
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, docId }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  if (!isGeneratedDocId(docId)) {
    return NextResponse.json({ error: `Unknown docId "${docId}"` }, { status: 400 });
  }

  const run = await getRun(runId);
  if (!run || !run.workflow_state || !run.routing) {
    return NextResponse.json({ error: "Run not found or not initialized" }, { status: 404 });
  }

  const rulebook = await loadRulebook();
  const activity =
    rulebook.activities.find((a) => a.key === run.activity_key) ?? rulebook.activities[0];
  const dag = buildDag(activity.documents);

  const before = run.workflow_state;
  const prevStatus: Record<string, DocStatus> = {};
  for (const [id, d] of Object.entries(before.docs)) prevStatus[id] = d.status;

  let next;
  try {
    next = sign(before, docId, signer, dag);
  } catch (e) {
    // Locked / deferred / unknown / not-an-assigned-approver / no-approvers-assigned.
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }

  const nowSigned = next.docs[docId].status === "Signed";
  // Documents newly activated by this signature (only possible when the doc fully signed).
  const activated = Object.values(next.docs)
    .filter((d) => prevStatus[d.id] === "Locked" && d.status === "Active")
    .map((d) => d.id);

  await updateWorkflowState(runId, next);
  const mySig = next.docs[docId].signatures.find((s) => s.userId === signer.userId);
  const signedAt = mySig?.signedAt ?? new Date().toISOString();

  // Part-11 ledger — one immutable row per signature, bound to a hash of the exact
  // signed content. Each approver's signature appends a row.
  const signedDoc = await getDocument(runId, docId);
  const contentHash = signedDoc
    ? createHash("sha256").update(JSON.stringify(signedDoc.content)).digest("hex")
    : null;
  const signatureId = await insertSignature(runId, {
    docId,
    signerName: signer.name,
    signerRole: signer.role,
    contentHash,
    activated,
  });
  // Mark this approver's assignment complete (drives the in-app "awaiting me" inbox).
  await recordApproverSignature(runId, docId, signer.userId, signatureId).catch(() => {});

  await appendAudit(runId, {
    actor: `${signer.name} — ${signer.role}`,
    action: nowSigned ? "sign_document" : "sign_document_partial",
    target: docId,
    detail: { signedAt, activated, contentHash, signerId: signer.userId, fullySigned: nowSigned },
  });

  // Report remaining approvers so the UI can show "2 of 3 signed".
  const approvers = await getDocumentApprovers(runId, docId);
  const remaining = approvers.filter((a) => !a.signed_at).length;

  return NextResponse.json({
    ok: true,
    docId,
    state: next,
    fullySigned: nowSigned,
    activated,
    signedAt,
    remainingApprovers: remaining,
  });
}
