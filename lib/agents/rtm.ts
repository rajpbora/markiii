// RTM derivation (CLAUDE.md golden rule #4 — the RTM is DERIVED, never authored).
//
// Given the four signed-off-stable documents (URS + IQ/OQ/PQ), build the traceability
// matrix by pure code: for each URS-NNN requirement, gather the IQ/OQ/PQ test cases
// whose `urs_trace` cites it, carry the requirement's own source citation as the
// spec/design ref, reserve the DQ and CSV columns (deferred branches), and set a trace
// status. No Anthropic call — this is deterministic linking over the emitted IDs.

import type { UrsDocument } from "../schemas/urs";
import type { QualificationProtocol } from "../schemas/testScript";
import {
  computeCoverage,
  CSV_RESERVED,
  DQ_RESERVED,
  RTM_PURPOSE,
  type RtmDocument,
  type RtmRow,
} from "../schemas/rtm";
import { renumberIds } from "../schemas/normalize";
import { rtmEditabilityMap } from "../schemas/fieldEditability";
import type { GeneratedDocument } from "../schemas/document";

/** Collect the IDs of test cases in one protocol whose urs_trace cites `ursId`. */
function refsFor(protocol: QualificationProtocol | undefined, ursId: string): string[] {
  if (!protocol) return [];
  return protocol.test_cases.filter((tc) => tc.urs_trace.includes(ursId)).map((tc) => tc.id);
}

/**
 * Derive the RTM from the upstream documents. Deterministic and side-effect-free; the
 * result is a fully-formed GeneratedDocument (kind "rtm") with its editability map.
 */
export function deriveRtm(
  urs: UrsDocument,
  iq: QualificationProtocol,
  oq: QualificationProtocol,
  pq: QualificationProtocol,
): GeneratedDocument {
  const rows: RtmRow[] = urs.requirements.map((req) => {
    const iq_refs = refsFor(iq, req.id);
    const oq_refs = refsFor(oq, req.id);
    const pq_refs = refsFor(pq, req.id);
    const traced = iq_refs.length + oq_refs.length + pq_refs.length > 0;
    return {
      id: "", // reassigned below
      urs_id: req.id,
      requirement: req.text,
      criticality: req.criticality,
      spec_ref: req.source,
      dq_ref: DQ_RESERVED,
      iq_refs,
      oq_refs,
      pq_refs,
      csv_ref: CSV_RESERVED,
      status: traced ? "Traced" : "Not traced",
    };
  });

  const numbered = renumberIds(rows, "RTM");
  const content: RtmDocument = {
    title: `Requirements Traceability Matrix — ${urs.title.replace(/^User Requirement Specification\s*[—-]?\s*/i, "")}`.trim(),
    purpose: RTM_PURPOSE,
    rows: numbered,
    coverage: computeCoverage(numbered),
  };
  const wrapped = { kind: "rtm" as const, ...content };

  return {
    docId: "rtm",
    content: wrapped,
    fieldEditability: rtmEditabilityMap(content),
    source: "live", // freshly derived this run (the DB check allows only live|fixture)
  };
}
