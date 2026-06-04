// The Validation Summary Report (VSR) — the terminal document (playbook §4; CLAUDE.md
// MVP scope). It closes the binder: scope, a summary of the URS/IQ/OQ/PQ activities,
// deviations & resolutions, an RTM coverage statement (all critical requirements
// traced), outstanding items, a release recommendation, and an approval block.
//
// User's choice: the VSR narrative is LLM-DRAFTED (MODEL_DRAFT) but GROUNDED on facts
// derived in code (test-case counts, the RTM coverage roll-up, the gap markers). The
// model writes prose only — it must not invent counts/coverage or an unconditional
// release verdict. The approval block is attached deterministically (never authored).
//
// Same authoring pattern as urs.ts: TS interface + JSON-schema builder for the
// `emit_document` tool + a tolerant validator.

import { asString, asStringArray, isObject } from "./normalize";
import type { ApprovalSignatory } from "./testScript";

export interface VsrDocument {
  title: string;
  scope: string; // system-generated narrative
  activity_summary: string; // narrative referencing the URS/IQ/OQ/PQ activities
  deviations: string; // deviations & resolutions (blank logs at draft)
  rtm_coverage_statement: string; // grounded on the RTM coverage roll-up
  outstanding_items: string[]; // [GAP]/[NEEDS SME REVIEW] items still open
  release_recommendation: string; // conditional language grounded on coverage
  approval: ApprovalSignatory[]; // attached deterministically (signature block)
}

// ── JSON schema for the `emit_document` tool ───────────────────────────────────────
export function buildVsrJsonSchema() {
  return {
    type: "object" as const,
    properties: {
      title: { type: "string", description: "VSR title including the equipment model." },
      scope: {
        type: "string",
        description: "What this validation covered (the equipment, the qualification phases).",
      },
      activity_summary: {
        type: "string",
        description:
          "Narrative summary of the URS/IQ/OQ/PQ activities, citing the supplied counts. Do not invent numbers.",
      },
      deviations: {
        type: "string",
        description:
          "Deviations & resolutions. At draft the protocol deviation logs are blank — state that none are recorded yet and they are captured at execution.",
      },
      rtm_coverage_statement: {
        type: "string",
        description:
          "A statement of RTM coverage grounded EXACTLY on the supplied coverage facts (e.g. all N critical requirements traced; list any untraced IDs).",
      },
      outstanding_items: {
        type: "array",
        items: { type: "string" },
        description:
          "Outstanding items still open — carry the supplied [GAP: …] / [NEEDS SME REVIEW] markers and any untraced critical requirements. Do not invent new ones.",
      },
      release_recommendation: {
        type: "string",
        description:
          "Release recommendation. If any critical requirement is untraced or gaps remain, this MUST be conditional ('recommended for release subject to execution and closure of outstanding items'), never unconditional.",
      },
    },
    required: ["title", "scope", "activity_summary", "rtm_coverage_statement", "release_recommendation"],
  };
}

// ── Validation / normalization ─────────────────────────────────────────────────────
const DEFAULT_APPROVAL: ApprovalSignatory[] = [
  { role: "Validation Lead", name: "", signature: "", date: "" },
  { role: "QA Approval", name: "", signature: "", date: "" },
];

/** Normalize model output into a known-good VsrDocument; always attach the approval block. */
export function validateVsr(raw: unknown): VsrDocument {
  const o = isObject(raw) ? raw : {};
  return {
    title: asString(o.title) || "Validation Summary Report",
    scope: asString(o.scope),
    activity_summary: asString(o.activity_summary),
    deviations:
      asString(o.deviations) ||
      "No deviations recorded at draft; protocol deviation logs are completed during execution.",
    rtm_coverage_statement: asString(o.rtm_coverage_statement),
    outstanding_items: asStringArray(o.outstanding_items),
    release_recommendation: asString(o.release_recommendation),
    approval: DEFAULT_APPROVAL.map((a) => ({ ...a })),
  };
}
