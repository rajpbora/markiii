// The field-editability map (CLAUDE.md golden rule #11). Every generated document
// emits a map tagging each field/region with one of four classes; the M6 form-view
// editor consumes it to decide affordance:
//
//   editable          — site/user data (acceptance criteria, performed-by, dates) → tinted input
//   locked-from-spec   — the SME-verified EquipmentSpec → plain text + lock glyph
//   system-generated   — agent-drafted narrative / structure → read-only in form-view
//   signature          — the Approve & Sign block
//
// The map is DERIVED DETERMINISTICALLY IN CODE from the document structure — it is not
// LLM-authored. This keeps the drafter's job to content only, and makes the class of
// every field auditable. Paths use dotted/bracketed notation (e.g.
// `test_cases[3].actual_result`) so the editor can address a single field.

import type { UrsDocument } from "./urs";
import type { QualificationProtocol } from "./testScript";
import type { RtmDocument } from "./rtm";
import type { VsrDocument } from "./vsr";

export type FieldClass =
  | "editable"
  | "locked-from-spec"
  | "system-generated"
  | "signature";

export interface FieldEditabilityEntry {
  path: string;
  class: FieldClass;
}

export type FieldEditabilityMap = FieldEditabilityEntry[];

/**
 * URS editability:
 *  - purpose / system_description narratives → system-generated
 *  - each requirement's text/category/criticality → system-generated (the drafted skeleton)
 *  - each requirement's source citation → system-generated
 *  - Acceptance-category requirements are the ones a site tailors → mark their text editable
 */
export function ursEditabilityMap(doc: UrsDocument): FieldEditabilityMap {
  const map: FieldEditabilityMap = [
    { path: "purpose", class: "system-generated" },
    { path: "system_description", class: "system-generated" },
  ];
  doc.requirements.forEach((req, i) => {
    // Acceptance criteria are site/product-specific — the engineer fills these in.
    const textClass: FieldClass =
      req.category === "Acceptance" ? "editable" : "system-generated";
    map.push({ path: `requirements[${i}].text`, class: textClass });
    map.push({ path: `requirements[${i}].category`, class: "system-generated" });
    map.push({ path: `requirements[${i}].criticality`, class: "system-generated" });
    map.push({ path: `requirements[${i}].source`, class: "system-generated" });
  });
  return map;
}

/**
 * IQ/OQ/PQ editability:
 *  - system_identification.{manufacturer,model} → locked-from-spec; {serial,asset_tag} → editable
 *  - narrative (objective/scope/prerequisites) → system-generated
 *  - per test case: test_step/method/acceptance_criteria/expected_result/source → system-generated
 *  - per test case: actual_result/pass_fail/performed_by/date → editable (execution-time)
 *  - deviation log rows → editable
 *  - pre/post approval blocks → signature
 */
export function protocolEditabilityMap(doc: QualificationProtocol): FieldEditabilityMap {
  const map: FieldEditabilityMap = [
    { path: "objective", class: "system-generated" },
    { path: "scope", class: "system-generated" },
    { path: "prerequisites", class: "system-generated" },
    { path: "system_identification.manufacturer", class: "locked-from-spec" },
    { path: "system_identification.model", class: "locked-from-spec" },
    { path: "system_identification.serial", class: "editable" },
    { path: "system_identification.asset_tag", class: "editable" },
  ];

  doc.test_cases.forEach((_tc, i) => {
    for (const col of ["test_step", "method", "acceptance_criteria", "expected_result", "source"]) {
      map.push({ path: `test_cases[${i}].${col}`, class: "system-generated" });
    }
    for (const col of ["actual_result", "pass_fail", "performed_by", "date"]) {
      map.push({ path: `test_cases[${i}].${col}`, class: "editable" });
    }
  });

  doc.deviation_log.forEach((_row, i) => {
    for (const col of ["description", "impact", "resolution"]) {
      map.push({ path: `deviation_log[${i}].${col}`, class: "editable" });
    }
  });

  doc.pre_approval.forEach((_s, i) => {
    map.push({ path: `pre_approval[${i}]`, class: "signature" });
  });
  doc.post_approval.forEach((_s, i) => {
    map.push({ path: `post_approval[${i}]`, class: "signature" });
  });

  return map;
}

/**
 * RTM editability: the whole matrix is DERIVED (golden rule #4) — every cell is
 * read-only in the form-view editor. Each row's fields map to system-generated.
 */
export function rtmEditabilityMap(doc: RtmDocument): FieldEditabilityMap {
  const map: FieldEditabilityMap = [{ path: "purpose", class: "system-generated" }];
  doc.rows.forEach((_row, i) => {
    for (const col of [
      "urs_id",
      "requirement",
      "criticality",
      "spec_ref",
      "dq_ref",
      "iq_refs",
      "oq_refs",
      "pq_refs",
      "csv_ref",
      "status",
    ]) {
      map.push({ path: `rows[${i}].${col}`, class: "system-generated" });
    }
  });
  return map;
}

/**
 * VSR editability: the narrative + derived sections are system-generated (read-only in
 * the form-view); the approval block is the signature gate (signed in M6).
 */
export function vsrEditabilityMap(doc: VsrDocument): FieldEditabilityMap {
  const map: FieldEditabilityMap = [
    { path: "scope", class: "system-generated" },
    { path: "activity_summary", class: "system-generated" },
    { path: "deviations", class: "system-generated" },
    { path: "rtm_coverage_statement", class: "system-generated" },
    { path: "release_recommendation", class: "system-generated" },
  ];
  doc.outstanding_items.forEach((_item, i) => {
    map.push({ path: `outstanding_items[${i}]`, class: "system-generated" });
  });
  doc.approval.forEach((_s, i) => {
    map.push({ path: `approval[${i}]`, class: "signature" });
  });
  return map;
}
