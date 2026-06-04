// The Requirements Traceability Matrix (RTM) — playbook §4; CLAUDE.md golden rule #4.
//
// The RTM is DERIVED, NEVER AUTHORED. It is assembled by code (lib/agents/rtm.ts) by
// linking each URS-NNN requirement to its spec/design ref, the qualification phase(s)
// that verify it, the verifying test-case IDs (collected from each test case's
// `urs_trace`), and a trace status. Columns are reserved for the deferred DQ and CSV
// branches (modeled only — not generated). No LLM touches this document.
//
// This module is just the typed shape plus a tolerant normalizer used when a stored RTM
// row is re-read from the database; the actual linking lives in lib/agents/rtm.ts.

import { renumberIds, asString, asStringArray, isObject } from "./normalize";
import type { Criticality } from "./urs";

export type TraceStatus = "Traced" | "Not traced";

/** Placeholder shown in the reserved DQ / CSV columns (deferred branches). */
export const DQ_RESERVED = "— (DQ deferred)";
export const CSV_RESERVED = "— (CSV deferred)";

/** One row of the matrix: a single URS requirement and everything that traces it. */
export interface RtmRow {
  id: string; // RTM-001 …, renumbered deterministically
  urs_id: string; // URS-NNN this row traces
  requirement: string; // the URS requirement text
  criticality: Criticality;
  spec_ref: string; // the URS requirement's source citation (spec/design ref) or [GAP: …]
  dq_ref: string; // reserved — DQ is deferred (modeled only)
  iq_refs: string[]; // IQ-NNN test-case IDs whose urs_trace includes urs_id
  oq_refs: string[]; // OQ-NNN …
  pq_refs: string[]; // PQ-NNN …
  csv_ref: string; // reserved — CSV is deferred (modeled only)
  status: TraceStatus; // Traced if any phase ref exists, else Not traced
}

/** Coverage roll-up — the grounding the VSR's coverage statement is built on. */
export interface RtmCoverage {
  critical_total: number;
  critical_traced: number;
  noncritical_total: number;
  noncritical_traced: number;
  untraced: string[]; // URS-IDs with no IQ/OQ/PQ coverage (criticals listed first)
  all_critical_traced: boolean;
}

export interface RtmDocument {
  title: string;
  purpose: string; // fixed system narrative — this is a derived matrix
  rows: RtmRow[];
  coverage: RtmCoverage;
}

export const RTM_PURPOSE =
  "This matrix is derived automatically by linking each URS requirement to its " +
  "verifying IQ/OQ/PQ test cases. DQ and CSV columns are reserved for the deferred " +
  "branches (modeled only). Trace status reflects test-case coverage; execution " +
  "results are recorded against the linked protocols.";

// ── Normalization (re-reading a stored row; the matrix itself is built in agents/rtm.ts)
function normalizeRow(raw: unknown): RtmRow {
  const o = isObject(raw) ? raw : {};
  const iq = asStringArray(o.iq_refs);
  const oq = asStringArray(o.oq_refs);
  const pq = asStringArray(o.pq_refs);
  const traced = iq.length + oq.length + pq.length > 0;
  return {
    id: "", // reassigned by renumberIds below
    urs_id: asString(o.urs_id),
    requirement: asString(o.requirement),
    criticality: asString(o.criticality) === "Critical" ? "Critical" : "Non-critical",
    spec_ref: asString(o.spec_ref),
    dq_ref: asString(o.dq_ref) || DQ_RESERVED,
    iq_refs: iq,
    oq_refs: oq,
    pq_refs: pq,
    csv_ref: asString(o.csv_ref) || CSV_RESERVED,
    status: asString(o.status) === "Traced" || traced ? "Traced" : "Not traced",
  };
}

export function validateRtm(raw: unknown): RtmDocument {
  const o = isObject(raw) ? raw : {};
  const rows = renumberIds((Array.isArray(o.rows) ? o.rows : []).map(normalizeRow), "RTM");
  return {
    title: asString(o.title) || "Requirements Traceability Matrix",
    purpose: asString(o.purpose) || RTM_PURPOSE,
    rows,
    coverage: computeCoverage(rows),
  };
}

/** Roll up coverage from the (already-linked) rows. Criticals are listed first in untraced. */
export function computeCoverage(rows: RtmRow[]): RtmCoverage {
  let critical_total = 0;
  let critical_traced = 0;
  let noncritical_total = 0;
  let noncritical_traced = 0;
  const untracedCritical: string[] = [];
  const untracedOther: string[] = [];
  for (const r of rows) {
    const traced = r.status === "Traced";
    if (r.criticality === "Critical") {
      critical_total++;
      if (traced) critical_traced++;
      else untracedCritical.push(r.urs_id);
    } else {
      noncritical_total++;
      if (traced) noncritical_traced++;
      else untracedOther.push(r.urs_id);
    }
  }
  return {
    critical_total,
    critical_traced,
    noncritical_total,
    noncritical_traced,
    untraced: [...untracedCritical, ...untracedOther],
    all_critical_traced: critical_traced === critical_total,
  };
}
