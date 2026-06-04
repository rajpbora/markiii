import type { DocId } from "../agents/rulebook.types";
import { isActivatable, type Dag } from "./dag";

// Pure / immutable status state machine (playbook §3). Every function returns a
// NEW WorkflowState; inputs are never mutated. Isomorphic (no Node-only APIs).
//
// Status set is exactly the spec's: Locked -> Active -> InProgress ->
// AwaitingSignature -> Signed, with Returned as the loop-back. "Deferred-ness"
// (DQ/CSV) is a boolean on the doc, not a status — so the enumerated states match
// the spec while the isDeferred guard stops deferred nodes from ever activating.

export type DocStatus =
  | "Locked"
  | "Active"
  | "InProgress"
  | "AwaitingSignature"
  | "Signed"
  | "Returned";

export interface Signer {
  name: string;
  role: string;
}

export interface SignatureRecord {
  docId: DocId;
  signer: Signer;
  signedAt: string; // ISO 8601
}

export interface DocState {
  id: DocId;
  status: DocStatus;
  isDeferred: boolean;
  signature: SignatureRecord | null;
  returnedReason: string | null;
}

export interface WorkflowState {
  docs: Record<string, DocState>; // keyed by DocId
  signedOrder: DocId[]; // chronological sign history (audit-friendly)
}

function cloneDocs(state: WorkflowState): Record<string, DocState> {
  const docs: Record<string, DocState> = {};
  for (const [id, d] of Object.entries(state.docs)) docs[id] = { ...d };
  return docs;
}

function signedSet(docs: Record<string, DocState>): Set<DocId> {
  const set = new Set<DocId>();
  for (const d of Object.values(docs)) if (d.status === "Signed") set.add(d.id);
  return set;
}

/**
 * URS -> Active; other Core-6 -> Locked; deferred DQ/CSV -> Locked (+ isDeferred,
 * rendered greyed). Pure.
 */
export function deriveInitialState(dag: Dag): WorkflowState {
  const docs: Record<string, DocState> = {};
  const empty: ReadonlySet<DocId> = new Set();
  for (const id of dag.order) {
    const node = dag.nodes.get(id)!;
    docs[id] = {
      id,
      status: isActivatable(dag, id, empty) ? "Active" : "Locked",
      isDeferred: node.isDeferred,
      signature: null,
      returnedReason: null,
    };
  }
  return { docs, signedOrder: [] };
}

/**
 * Approve & Sign — the gate. Flips docId to Signed (+ SignatureRecord), then
 * activates any dependent whose full prerequisite set is now Signed AND which is
 * not deferred. Throws if the doc is Locked or Deferred; idempotent if already
 * Signed. Pure/immutable.
 */
export function sign(
  state: WorkflowState,
  docId: DocId,
  signer: Signer,
  dag: Dag,
  now: () => string = () => new Date().toISOString(),
): WorkflowState {
  const current = state.docs[docId];
  if (!current) throw new Error(`sign: unknown doc "${docId}"`);
  if (current.isDeferred) {
    throw new Error(`sign: "${docId}" is deferred and cannot be signed`);
  }
  if (current.status === "Locked") {
    throw new Error(`sign: "${docId}" is Locked — prerequisites are unsigned`);
  }
  if (current.status === "Signed") return state; // idempotent no-op

  const docs = cloneDocs(state);
  docs[docId] = {
    ...docs[docId],
    status: "Signed",
    signature: { docId, signer, signedAt: now() },
    returnedReason: null,
  };

  const signed = signedSet(docs);
  for (const depId of dag.nodes.get(docId)?.dependents ?? []) {
    const dep = docs[depId];
    if (!dep || dep.isDeferred) continue;
    if (dep.status === "Locked" && isActivatable(dag, depId, signed)) {
      docs[depId] = { ...dep, status: "Active" };
    }
  }

  return { docs, signedOrder: [...state.signedOrder, docId] };
}

/**
 * Returned loop-back. Marks docId -> Returned (clears its signature) and re-locks
 * every transitive dependent that had advanced, clearing their signatures.
 * Deferred nodes are left untouched. Pure/immutable.
 */
export function returnDoc(
  state: WorkflowState,
  docId: DocId,
  reason: string,
  dag: Dag,
): WorkflowState {
  const current = state.docs[docId];
  if (!current) throw new Error(`returnDoc: unknown doc "${docId}"`);
  if (current.isDeferred) throw new Error(`returnDoc: "${docId}" is deferred`);

  const docs = cloneDocs(state);
  docs[docId] = {
    ...docs[docId],
    status: "Returned",
    signature: null,
    returnedReason: reason,
  };

  const stack = [...(dag.nodes.get(docId)?.dependents ?? [])];
  const seen = new Set<DocId>();
  while (stack.length > 0) {
    const id = stack.pop() as DocId;
    if (seen.has(id)) continue;
    seen.add(id);
    const d = docs[id];
    if (!d || d.isDeferred) continue;
    if (d.status !== "Locked") {
      docs[id] = { ...d, status: "Locked", signature: null, returnedReason: null };
    }
    for (const next of dag.nodes.get(id)?.dependents ?? []) stack.push(next);
  }

  const stillSigned = signedSet(docs);
  const order = state.signedOrder.filter((id) => stillSigned.has(id));
  return { docs, signedOrder: order };
}

/** UX-only transition (e.g. Active -> InProgress on first edit). Pure. */
export function setStatus(
  state: WorkflowState,
  docId: DocId,
  next: DocStatus,
): WorkflowState {
  if (!state.docs[docId]) throw new Error(`setStatus: unknown doc "${docId}"`);
  const docs = cloneDocs(state);
  docs[docId] = { ...docs[docId], status: next };
  return { docs, signedOrder: state.signedOrder };
}
