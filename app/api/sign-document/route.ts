import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import {
  getRun,
  getDocument,
  updateWorkflowState,
  appendAudit,
  insertSignature,
} from "@/lib/db/queries";
import { loadRulebook } from "@/lib/agents/rulebook";
import { buildDag } from "@/lib/workflow/dag";
import { sign, type Signer, type DocStatus } from "@/lib/workflow/stateMachine";
import { isGeneratedDocId } from "@/lib/schemas/document";

export const runtime = "nodejs";

// THE SIGNATURE GATE (CLAUDE.md golden rule #10). POST { runId, docId, signer } →
// flip the document to Signed, record signer + role + timestamp in the workflow state
// AND the audit log, then activate any document whose full prerequisite set is now
// Signed (the DocuSign unlock). The state machine (lib/workflow/stateMachine.ts) is the
// single authority for which docs unlock; this route just persists its output.
//
// The demo enforces ONLY the signature gate — fields may be blank/dummy; signing is
// never blocked on field completion.

export async function POST(req: Request) {
  let runId = "";
  let docId = "";
  let signer: Signer | null = null;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      docId?: unknown;
      signer?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    docId = typeof body.docId === "string" ? body.docId : "";
    const s = body.signer as { name?: unknown; role?: unknown } | undefined;
    if (s && typeof s.name === "string" && typeof s.role === "string") {
      signer = { name: s.name, role: s.role };
    }
  } catch {
    return NextResponse.json(
      { error: "Expected JSON body { runId, docId, signer }" },
      { status: 400 },
    );
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  if (!isGeneratedDocId(docId)) {
    return NextResponse.json({ error: `Unknown docId "${docId}"` }, { status: 400 });
  }
  if (!signer || !signer.name.trim()) {
    return NextResponse.json(
      { error: "A signer name + role is required to sign" },
      { status: 400 },
    );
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
    // Locked / deferred / unknown doc — the gate refuses out-of-order signing.
    return NextResponse.json({ error: (e as Error).message }, { status: 409 });
  }

  // Which documents newly activated as a result of this signature (the unlock event).
  const activated = Object.values(next.docs)
    .filter((d) => prevStatus[d.id] === "Locked" && d.status === "Active")
    .map((d) => d.id);

  await updateWorkflowState(runId, next);
  const signedAt = next.docs[docId].signature?.signedAt ?? new Date().toISOString();

  // Part-11 ledger (M7): record an immutable signature row bound to a hash of the exact
  // document content that was signed (so the signed version is provable later). The
  // workflow_state JSON remains the live state machine; this is the append-only record.
  const signedDoc = await getDocument(runId, docId);
  const contentHash = signedDoc
    ? createHash("sha256").update(JSON.stringify(signedDoc.content)).digest("hex")
    : null;
  await insertSignature(runId, {
    docId,
    signerName: signer.name,
    signerRole: signer.role,
    contentHash,
    activated,
  });
  await appendAudit(runId, {
    actor: `${signer.name} — ${signer.role}`,
    action: "sign_document",
    target: docId,
    detail: { signedAt, activated, contentHash },
  });

  return NextResponse.json({ ok: true, docId, state: next, activated, signedAt });
}
