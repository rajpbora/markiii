import type { DocId, RuleDocument } from "../agents/rulebook.types";

// Isomorphic (no fs / no Node-only APIs) so it runs identically on the server,
// in the browser, and in tests.

export interface DagEdge {
  from: DocId; // prerequisite
  to: DocId; // dependent
}

export interface DagNode {
  id: DocId;
  name: string;
  dependsOn: DocId[]; // direct prerequisites
  dependents: DocId[]; // reverse edges (who unlocks when this is signed)
  isMvp: boolean;
  isDerived: boolean;
  isTerminal: boolean;
  isDeferred: boolean; // !mvp — never gates Core-6 and never auto-activates
}

export interface Dag {
  nodes: Map<DocId, DagNode>;
  order: DocId[]; // deterministic topological order
  edges: DagEdge[];
}

/**
 * Build the immutable graph. Edges come ONLY from `depends_on` — the mermaid
 * "deferred" dashed edges (DQ⇢IQ, CSV⇢RTM) are deliberately not prerequisites,
 * so deferred nodes never block the Core-6 chain. Throws on dangling edge / cycle.
 */
export function buildDag(docs: RuleDocument[]): Dag {
  const nodes = new Map<DocId, DagNode>();
  for (const d of docs) {
    nodes.set(d.id, {
      id: d.id,
      name: d.name,
      dependsOn: [...d.depends_on],
      dependents: [],
      isMvp: d.mvp,
      isDerived: Boolean(d.derived),
      isTerminal: Boolean(d.terminal),
      isDeferred: !d.mvp,
    });
  }

  const edges: DagEdge[] = [];
  for (const d of docs) {
    for (const dep of d.depends_on) {
      const prereq = nodes.get(dep);
      if (!prereq) {
        throw new Error(`dag: ${d.id} depends on missing doc "${dep}"`);
      }
      prereq.dependents.push(d.id);
      edges.push({ from: dep, to: d.id });
    }
  }

  return { nodes, order: topoOrder(nodes, docs), edges };
}

/** Kahn's algorithm with a deterministic tie-break by rulebook declaration order. */
function topoOrder(nodes: Map<DocId, DagNode>, docs: RuleDocument[]): DocId[] {
  const indexOf = new Map<DocId, number>();
  docs.forEach((d, i) => indexOf.set(d.id, i));
  const byIndex = (a: DocId, b: DocId) =>
    (indexOf.get(a) ?? 0) - (indexOf.get(b) ?? 0);

  const indegree = new Map<DocId, number>();
  for (const n of nodes.values()) indegree.set(n.id, n.dependsOn.length);

  const ready = docs.filter((d) => (indegree.get(d.id) ?? 0) === 0).map((d) => d.id);
  ready.sort(byIndex);

  const order: DocId[] = [];
  while (ready.length > 0) {
    const id = ready.shift() as DocId;
    order.push(id);
    const dependents = [...(nodes.get(id)?.dependents ?? [])].sort(byIndex);
    for (const dep of dependents) {
      const next = (indegree.get(dep) ?? 0) - 1;
      indegree.set(dep, next);
      if (next === 0) {
        ready.push(dep);
        ready.sort(byIndex);
      }
    }
  }

  if (order.length !== nodes.size) {
    throw new Error("dag: cycle detected (topological sort incomplete)");
  }
  return order;
}

export function prerequisitesFor(dag: Dag, id: DocId): DocId[] {
  const node = dag.nodes.get(id);
  if (!node) throw new Error(`dag: unknown doc "${id}"`);
  return [...node.dependsOn];
}

export function dependentsOf(dag: Dag, id: DocId): DocId[] {
  const node = dag.nodes.get(id);
  if (!node) throw new Error(`dag: unknown doc "${id}"`);
  return [...node.dependents];
}

/**
 * Activatable iff the node is NOT deferred AND every prerequisite is in signedSet.
 * URS (no prereqs, mvp) is activatable from the empty set; deferred DQ/CSV are
 * NEVER activatable — this is the guard that stops sign(URS) from unlocking them.
 */
export function isActivatable(
  dag: Dag,
  id: DocId,
  signedSet: ReadonlySet<DocId>,
): boolean {
  const node = dag.nodes.get(id);
  if (!node) throw new Error(`dag: unknown doc "${id}"`);
  if (node.isDeferred) return false;
  return node.dependsOn.every((dep) => signedSet.has(dep));
}

export function topologicalOrder(dag: Dag): DocId[] {
  return [...dag.order];
}
