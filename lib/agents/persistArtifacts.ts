// Persistence helpers (M7) — pure functions that turn a generated document's content
// into the normalized rows the audit/traceability tables store. Kept side-effect-free
// (no DB) so they are unit-testable; the routes call them and pass the result to the
// queries (replaceEmittedIds / replaceTraceabilityLinks).

import type { DocumentContent } from "../schemas/document";
import type { RtmDocument } from "../schemas/rtm";
import type { EmittedId, TraceabilityLink } from "../db/queries";

/**
 * Every stable emitted ID a document carries, with its kind:
 *   URS requirements → "requirement", IQ/OQ/PQ test cases → "test_case",
 *   RTM rows → "rtm_row". VSR emits no traced IDs (narrative + approval only).
 */
export function extractEmittedIds(content: DocumentContent): EmittedId[] {
  if (content.kind === "urs") {
    return content.requirements.map((r) => ({ emittedId: r.id, kind: "requirement" }));
  }
  if (content.kind === "protocol") {
    return content.test_cases.map((t) => ({ emittedId: t.id, kind: "test_case" }));
  }
  if (content.kind === "rtm") {
    return content.rows.map((r) => ({ emittedId: r.id, kind: "rtm_row" }));
  }
  return [];
}

/**
 * Explode the derived RTM into normalized links — one row per (urs_id × phase × test
 * case) — so "which tests verify URS-005?" is a query, not a JSON parse. Untraced
 * requirements produce no link rows (their absence is itself the coverage gap).
 */
export function deriveTraceabilityLinks(rtm: RtmDocument): TraceabilityLink[] {
  const links: TraceabilityLink[] = [];
  for (const row of rtm.rows) {
    const phases: [TraceabilityLink["phase"], string[]][] = [
      ["iq", row.iq_refs],
      ["oq", row.oq_refs],
      ["pq", row.pq_refs],
    ];
    for (const [phase, refs] of phases) {
      for (const testId of refs) {
        links.push({ ursId: row.urs_id, phase, testId, status: row.status });
      }
    }
  }
  return links;
}
