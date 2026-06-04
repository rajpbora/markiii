// Shared structure for the three executable qualification protocols (IQ / OQ / PQ).
//
// Golden rule #3: IQ/OQ/PQ are STRUCTURED TEST SCRIPTS, not prose. Each protocol is a
// table of test cases — { id, test_step, method, acceptance_criteria, expected_result,
// actual_result, pass_fail, performed_by, date } — plus a deviation log and pre/post
// approval blocks. The four execution-time columns (actual_result, pass_fail,
// performed_by, date) are ALWAYS emitted blank: they are filled by the operator when
// the protocol is run, never by the drafter.
//
// Same authoring pattern as lib/schemas/equipmentSpec.ts: a plain TS interface, a JSON
// schema builder for the Anthropic `emit_document` tool, and a tolerant validator that
// never trusts model output verbatim (it blanks the execution columns and renumbers the
// test-case IDs deterministically so the M5 RTM can link to stable IDs).

import { renumberIds, asString, asStringArray, isObject } from "./normalize";

export type ProtocolId = "iq" | "oq" | "pq";

/** One executable test case. The four blank fields are filled at execution time. */
export interface TestCase {
  id: string; // <PREFIX>-NNN, renumbered deterministically (e.g. OQ-014)
  test_step: string; // what to do — system-generated
  method: string; // how to verify — system-generated
  acceptance_criteria: string; // pass condition — system-generated
  expected_result: string; // system-generated
  actual_result: ""; // blank — execution
  pass_fail: ""; // blank — execution
  performed_by: ""; // blank — execution
  date: ""; // blank — execution
  source: string; // <source: brochure p.X> | <source: 21 CFR 211.x> | [GAP: …]
  urs_trace: string[]; // URS-IDs this case verifies (feeds the derived RTM in M5)
}

/** A blank deviation-log row (structure only; filled during execution). */
export interface DeviationRow {
  id: string; // DEV-NNN
  description: "";
  impact: "";
  resolution: "";
}

/** A signature line in the pre/post approval blocks (signed in M6). */
export interface ApprovalSignatory {
  role: string; // e.g. "Prepared by", "QA Approval"
  name: "";
  signature: "";
  date: "";
}

export interface SystemIdentification {
  manufacturer: string;
  model: string;
  serial: string; // typically [GAP: …] — not on a brochure
  asset_tag: string; // typically [GAP: …]
}

export interface QualificationProtocol {
  doc_id: ProtocolId;
  title: string;
  objective: string; // system-generated
  scope: string; // system-generated
  prerequisites: string; // e.g. "IQ complete and approved"
  references: string[]; // URS, standards, manuals
  system_identification: SystemIdentification; // locked-from-spec (+ [GAP] for serial/asset)
  test_cases: TestCase[];
  deviation_log: DeviationRow[]; // a few blank rows
  pre_approval: ApprovalSignatory[]; // Prepared by / Reviewed by
  post_approval: ApprovalSignatory[]; // QA Approval
}

// ── JSON schema for the `emit_document` tool (IQ/OQ/PQ share this shape) ──────────
// Non-strict guide for the model; re-validated by validateProtocol. The execution
// columns are intentionally absent from the schema so the model can't pre-fill them.
export function buildProtocolJsonSchema(prefix: string, testItemGuidance: string) {
  return {
    type: "object" as const,
    properties: {
      title: { type: "string", description: "Protocol title incl. equipment model." },
      objective: { type: "string", description: "Objective/purpose narrative." },
      scope: { type: "string", description: "Scope narrative." },
      prerequisites: {
        type: "string",
        description: "Prerequisite qualification state (e.g. 'IQ complete and approved').",
      },
      references: {
        type: "array",
        items: { type: "string" },
        description: "Reference documents (URS, standards, manuals, drawings).",
      },
      system_identification: {
        type: "object",
        properties: {
          manufacturer: { type: "string" },
          model: { type: "string" },
          serial: { type: "string", description: "Use [GAP: serial number] if not known." },
          asset_tag: { type: "string", description: "Use [GAP: asset tag] if not known." },
        },
      },
      test_cases: {
        type: "array",
        description:
          `The executable test script. Cover: ${testItemGuidance}. Emit ONE row per ` +
          `discrete check. IDs like ${prefix}-001 (they will be renumbered). Do NOT fill ` +
          `actual_result / pass_fail / performed_by / date — those are blank for execution.`,
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: `e.g. ${prefix}-001` },
            test_step: { type: "string", description: "The action / what is verified." },
            method: { type: "string", description: "How to perform/verify the step." },
            acceptance_criteria: { type: "string", description: "The pass condition." },
            expected_result: { type: "string", description: "The expected observation." },
            source: {
              type: "string",
              description:
                "Citation: <source: brochure p.X> or <source: 21 CFR 211.x>, or [GAP: …] if site/SME input is needed.",
            },
            urs_trace: {
              type: "array",
              items: { type: "string" },
              description: "URS-IDs this case verifies (e.g. ['URS-004']).",
            },
          },
          required: ["test_step", "method", "acceptance_criteria", "expected_result", "source"],
        },
      },
    },
    required: ["title", "objective", "test_cases"],
  };
}

// ── Validation / normalization ───────────────────────────────────────────────────
const PREFIX: Record<ProtocolId, string> = { iq: "IQ", oq: "OQ", pq: "PQ" };

function normalizeSystemId(raw: unknown): SystemIdentification {
  const o = isObject(raw) ? raw : {};
  return {
    manufacturer: asString(o.manufacturer),
    model: asString(o.model),
    serial: asString(o.serial),
    asset_tag: asString(o.asset_tag),
  };
}

function normalizeTestCase(raw: unknown): TestCase {
  const o = isObject(raw) ? raw : {};
  return {
    id: "", // assigned by renumberIds below
    test_step: asString(o.test_step),
    method: asString(o.method),
    acceptance_criteria: asString(o.acceptance_criteria),
    expected_result: asString(o.expected_result),
    actual_result: "",
    pass_fail: "",
    performed_by: "",
    date: "",
    source: asString(o.source),
    urs_trace: asStringArray(o.urs_trace),
  };
}

/** A small block of blank deviation rows so the executed protocol has somewhere to log. */
function blankDeviationLog(prefix: string, n = 3): DeviationRow[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `DEV-${String(i + 1).padStart(3, "0")}`,
    description: "" as const,
    impact: "" as const,
    resolution: "" as const,
  }));
}

const DEFAULT_PRE_APPROVAL: ApprovalSignatory[] = [
  { role: "Prepared by", name: "", signature: "", date: "" },
  { role: "Reviewed by", name: "", signature: "", date: "" },
];
const DEFAULT_POST_APPROVAL: ApprovalSignatory[] = [
  { role: "QA Approval", name: "", signature: "", date: "" },
];

/**
 * Normalize whatever the model returned into a known-good QualificationProtocol:
 * blank the four execution columns, renumber test-case IDs to <PREFIX>-NNN, and
 * always attach a deviation log + approval blocks even if the model omitted them.
 */
export function validateProtocol(docId: ProtocolId, raw: unknown): QualificationProtocol {
  const o = isObject(raw) ? raw : {};
  const prefix = PREFIX[docId];

  const rawCases = Array.isArray(o.test_cases) ? o.test_cases : [];
  const cases = renumberIds(rawCases.map(normalizeTestCase), prefix);

  return {
    doc_id: docId,
    title: asString(o.title) || `${prefix} Protocol`,
    objective: asString(o.objective),
    scope: asString(o.scope),
    prerequisites: asString(o.prerequisites),
    references: asStringArray(o.references),
    system_identification: normalizeSystemId(o.system_identification),
    test_cases: cases,
    deviation_log: blankDeviationLog(prefix),
    pre_approval: DEFAULT_PRE_APPROVAL.map((a) => ({ ...a })),
    post_approval: DEFAULT_POST_APPROVAL.map((a) => ({ ...a })),
  };
}
