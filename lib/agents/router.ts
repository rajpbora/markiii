import type { Activity, DocId } from "./rulebook.types";
import { loadRulebook } from "./rulebook";
import { buildDag, type DagEdge } from "../workflow/dag";

// DETERMINISTIC router. No LLM, no network. Free text -> activity key (by trigger
// match) -> the rulebook's fixed Core-6 + deferred doc set, topologically ordered.
// Golden rule #1: the model never decides the doc set or order.

export interface RoutedDocument {
  id: DocId;
  name: string;
  template: string;
  dependsOn: DocId[];
  isMvp: boolean; // Core-6 if true; deferred/greyed if false
  isDerived: boolean; // RTM
  isTerminal: boolean; // VSR
  isDeferred: boolean; // DQ, CSV
}

export interface RoutingResult {
  matched: boolean;
  activityKey: string | null;
  activityLabel: string | null;
  standards: string[];
  matchedTriggers: string[]; // which trigger strings fired (provenance / debug)
  documents: RoutedDocument[]; // topologically ordered, mvp + deferred flagged
  edges: DagEdge[];
}

function noMatch(): RoutingResult {
  return {
    matched: false,
    activityKey: null,
    activityLabel: null,
    standards: [],
    matchedTriggers: [],
    documents: [],
    edges: [],
  };
}

/**
 * Pure core (used by the async wrapper and by unit tests). Lowercased substring
 * match of `freeText` against each activity's triggers; the first activity with
 * >=1 hit wins (single-activity MVP, written to generalize).
 */
export function routeActivityWith(
  freeText: string,
  activities: Activity[],
): RoutingResult {
  const hay = freeText.toLowerCase();
  for (const activity of activities) {
    const matchedTriggers = activity.triggers.filter((t) =>
      hay.includes(t.toLowerCase()),
    );
    if (matchedTriggers.length === 0) continue;

    const dag = buildDag(activity.documents);
    const byId = new Map(activity.documents.map((d) => [d.id, d] as const));
    const documents: RoutedDocument[] = dag.order.map((id) => {
      const node = dag.nodes.get(id)!;
      const doc = byId.get(id)!;
      return {
        id: node.id,
        name: node.name,
        template: doc.template,
        dependsOn: node.dependsOn,
        isMvp: node.isMvp,
        isDerived: node.isDerived,
        isTerminal: node.isTerminal,
        isDeferred: node.isDeferred,
      };
    });

    return {
      matched: true,
      activityKey: activity.key,
      activityLabel: activity.label,
      standards: activity.standards,
      matchedTriggers,
      documents,
      edges: dag.edges,
    };
  }
  return noMatch();
}

/** Async wrapper used by the API route: loads the on-disk rulebook, then routes. */
export async function routeActivity(freeText: string): Promise<RoutingResult> {
  const rb = await loadRulebook();
  return routeActivityWith(freeText, rb.activities);
}
