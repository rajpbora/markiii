// The gap-elicitation catalog (playbook §6 / §7 step 4). The locked EquipmentSpec
// only covers what a manufacturer datasheet states. The qualification documents
// need a second class of input the brochure can NEVER supply: site-specific and
// operational data — the site's actual utility provisioning, the product-contact
// material, the PQ test recipe + batch parameters, product-spec acceptance
// criteria, the cleanroom environment, and governing SOP references.
//
// This file is the DERIVED checklist. It is not LLM-authored: each field declares
// `consumedBy` (which documents will use it — derived from the URS/IQ/OQ/PQ
// structures in playbook §4) and an optional `prefillFromSpec` mapping so anything
// already known from the locked spec seeds the form. Empty answers flow downstream
// as [GAP: …] markers (golden rule #6); nothing is fabricated.
//
// Plain TS + a hand-written validator, mirroring lib/schemas/equipmentSpec.ts.

import type { DocId } from "../agents/rulebook.types";
import {
  type EquipmentSpec,
  type SpecFieldKey,
  type SpecFieldStatusMap,
} from "./equipmentSpec";

export type GapFieldKind = "text" | "textarea" | "select";

export type GapGroup =
  | "utilities"
  | "materials"
  | "pq_recipe"
  | "acceptance"
  | "environment"
  | "sops";

export const GAP_GROUP_LABELS: Record<GapGroup, string> = {
  utilities: "Site utilities",
  materials: "Materials of construction",
  pq_recipe: "PQ product & recipe",
  acceptance: "Acceptance criteria",
  environment: "Facility environment",
  sops: "SOP references",
};

export interface GapFieldMeta {
  key: string;
  label: string;
  group: GapGroup;
  kind: GapFieldKind;
  unit?: string;
  placeholder?: string;
  options?: string[];
  /** Which documents will consume this input (derived from the doc structures). */
  consumedBy: DocId[];
  /** Seed from the locked spec when this datasheet field is known. */
  prefillFromSpec?: SpecFieldKey;
  /** One-line context shown under the field (e.g. the regulatory tie). */
  help?: string;
}

/**
 * The derived checklist. Order here drives the form layout. `consumedBy` documents
 * the derivation from playbook §4 (URS §7 materials / §8 utilities / §11 acceptance;
 * IQ utilities + materials tests; OQ setpoint ranges; PQ recipe + acceptance).
 */
export const GAP_FIELDS: GapFieldMeta[] = [
  // ── Site utilities — the site's ACTUAL provisioning (URS §8, IQ utilities) ──────
  {
    key: "site_electrical_supply",
    label: "Electrical supply (site)",
    group: "utilities",
    kind: "text",
    placeholder: "e.g. 400 V, 3-phase, 50 Hz, 32 A",
    consumedBy: ["urs", "iq"],
    prefillFromSpec: "electrical_supply",
    help: "The site's actual connection — confirm against the equipment's rating.",
  },
  {
    key: "site_compressed_air",
    label: "Compressed air (site)",
    group: "utilities",
    kind: "text",
    placeholder: "e.g. 6 bar, clean dry air, ISO 8573-1",
    consumedBy: ["urs", "iq"],
    prefillFromSpec: "compressed_air",
  },
  {
    key: "site_exhaust_hvac",
    label: "Exhaust / HVAC tie-in (site)",
    group: "utilities",
    kind: "text",
    placeholder: "e.g. ducted to central dust extraction, 1200 m³/h",
    consumedBy: ["urs", "iq"],
    prefillFromSpec: "exhaust",
  },

  // ── Materials of construction (URS §7, IQ documentation/material certs) ──────────
  {
    key: "product_contact_material",
    label: "Product-contact material",
    group: "materials",
    kind: "text",
    placeholder: "e.g. 316L stainless steel",
    consumedBy: ["urs", "iq"],
    prefillFromSpec: "product_contact_material",
  },
  {
    key: "surface_finish_Ra",
    label: "Surface finish (Ra)",
    group: "materials",
    kind: "text",
    unit: "µm",
    placeholder: "e.g. ≤ 0.8",
    consumedBy: ["urs", "iq"],
  },

  // ── PQ product & recipe — never on a datasheet (PQ) ─────────────────────────────
  {
    key: "pq_test_material",
    label: "Test material",
    group: "pq_recipe",
    kind: "select",
    options: ["Placebo", "Active product"],
    consumedBy: ["pq"],
    help: "What the PQ runs on under production conditions.",
  },
  {
    key: "pq_recipe_ref",
    label: "Recipe / formulation ref",
    group: "pq_recipe",
    kind: "text",
    placeholder: "e.g. FRM-0421 rev B",
    consumedBy: ["pq"],
  },
  {
    key: "pq_batch_size",
    label: "Batch size",
    group: "pq_recipe",
    kind: "text",
    placeholder: "e.g. 250 kg / 1,000,000 tablets",
    consumedBy: ["pq"],
  },
  {
    key: "pq_run_speeds",
    label: "Run speeds",
    group: "pq_recipe",
    kind: "text",
    placeholder: "min / target / max RPM",
    consumedBy: ["pq", "oq"],
  },
  {
    key: "pq_num_batches",
    label: "Number of runs / batches",
    group: "pq_recipe",
    kind: "text",
    placeholder: "e.g. 3 consecutive batches",
    consumedBy: ["pq"],
  },

  // ── Acceptance criteria — tied to product spec / USP (PQ, OQ setpoints) ──────────
  {
    key: "ac_tablet_weight",
    label: "Tablet weight (target + RSD)",
    group: "acceptance",
    kind: "text",
    placeholder: "e.g. 500 mg ± 5%, RSD ≤ 2%",
    consumedBy: ["pq", "oq"],
    help: "Tied to the product spec / USP monograph.",
  },
  {
    key: "ac_hardness",
    label: "Hardness",
    group: "acceptance",
    kind: "text",
    unit: "N",
    placeholder: "e.g. 80–120 N",
    consumedBy: ["pq"],
    help: "Tied to the product spec / USP monograph.",
  },
  {
    key: "ac_thickness",
    label: "Thickness",
    group: "acceptance",
    kind: "text",
    unit: "mm",
    placeholder: "e.g. 4.2 ± 0.2 mm",
    consumedBy: ["pq"],
  },
  {
    key: "ac_friability",
    label: "Friability",
    group: "acceptance",
    kind: "text",
    placeholder: "e.g. ≤ 1.0% (USP <1216>)",
    consumedBy: ["pq"],
    help: "Tied to the product spec / USP monograph.",
  },
  {
    key: "ac_disintegration",
    label: "Disintegration",
    group: "acceptance",
    kind: "text",
    placeholder: "e.g. ≤ 15 min (USP <701>)",
    consumedBy: ["pq"],
    help: "Tied to the product spec / USP monograph.",
  },
  {
    key: "ac_content_uniformity",
    label: "Content uniformity",
    group: "acceptance",
    kind: "text",
    placeholder: "e.g. AV ≤ 15 (USP <905>)",
    consumedBy: ["pq"],
    help: "Tied to the product spec / USP monograph.",
  },

  // ── Facility environment (URS §8, OQ environmental conditions) ──────────────────
  {
    key: "env_cleanroom_class",
    label: "Cleanroom classification",
    group: "environment",
    kind: "select",
    options: ["CNC (controlled, not classified)", "Grade D", "Grade C", "Other"],
    consumedBy: ["urs", "oq"],
  },
  {
    key: "env_temperature",
    label: "Temperature range",
    group: "environment",
    kind: "text",
    placeholder: "e.g. 20–25 °C",
    consumedBy: ["urs", "oq"],
  },
  {
    key: "env_humidity",
    label: "Relative humidity range",
    group: "environment",
    kind: "text",
    placeholder: "e.g. 35–55% RH",
    consumedBy: ["urs", "oq"],
  },

  // ── SOP references (URS §10, IQ documentation) ──────────────────────────────────
  {
    key: "sop_calibration",
    label: "Calibration SOP",
    group: "sops",
    kind: "text",
    placeholder: "e.g. SOP-CAL-014",
    consumedBy: ["urs", "iq"],
  },
  {
    key: "sop_cleaning",
    label: "Cleaning SOP",
    group: "sops",
    kind: "text",
    placeholder: "e.g. SOP-CLN-007",
    consumedBy: ["urs", "iq"],
  },
  {
    key: "sop_operation_maintenance",
    label: "Operation & maintenance SOP",
    group: "sops",
    kind: "text",
    placeholder: "e.g. SOP-OPS-031",
    consumedBy: ["urs", "iq"],
  },
  {
    key: "sop_data_integrity",
    label: "Data-integrity SOP",
    group: "sops",
    kind: "text",
    placeholder: "e.g. SOP-DI-002",
    consumedBy: ["urs", "iq"],
  },
];

const GAP_KEYS: string[] = GAP_FIELDS.map((f) => f.key);
const GAP_KEY_SET = new Set<string>(GAP_KEYS);

/** Distinct groups in field-declaration order (drives the section layout). */
export const GAP_GROUP_ORDER: GapGroup[] = GAP_FIELDS.reduce<GapGroup[]>((acc, f) => {
  if (!acc.includes(f.group)) acc.push(f.group);
  return acc;
}, []);

export interface GapInputs {
  answers: Record<string, string>;
  na: Record<string, boolean>;
}

/** Empty answers — every field blank, nothing marked N/A. */
export function emptyGapAnswers(): GapInputs {
  return { answers: {}, na: {} };
}

/**
 * Seed answers from the locked spec: for each GAP_FIELDS entry with a
 * `prefillFromSpec` mapping, copy the spec value when it's known (non-null and the
 * field wasn't marked unknown at the gate). Returns the prefilled keys so the UI can
 * flag them ("from datasheet — confirm for site"). True gaps are left empty.
 */
export function prefillFromSpec(
  spec: EquipmentSpec,
  fieldStatus: SpecFieldStatusMap | null,
): { answers: Record<string, string>; prefilled: Set<string> } {
  const answers: Record<string, string> = {};
  const prefilled = new Set<string>();
  for (const f of GAP_FIELDS) {
    if (!f.prefillFromSpec) continue;
    const v = spec[f.prefillFromSpec];
    const status = fieldStatus?.[f.prefillFromSpec];
    if (v === null || v === undefined || v === "") continue;
    if (status === "unknown") continue;
    answers[f.key] = String(v);
    prefilled.add(f.key);
  }
  return { answers, prefilled };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Normalize whatever the client sent into known-good GapInputs: whitelist keys to
 * the catalog, coerce answer values to string, keep only truthy N/A flags. Tolerant
 * by design — client input is never trusted verbatim.
 */
export function validateGapInputs(raw: unknown): GapInputs {
  const obj = isObject(raw) ? raw : {};
  const rawAnswers = isObject(obj.answers) ? obj.answers : {};
  const rawNa = isObject(obj.na) ? obj.na : {};

  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawAnswers)) {
    if (!GAP_KEY_SET.has(k)) continue;
    if (v === null || v === undefined) continue;
    const s = typeof v === "string" ? v : String(v);
    if (s === "") continue;
    answers[k] = s;
  }

  const na: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(rawNa)) {
    if (!GAP_KEY_SET.has(k)) continue;
    if (v === true) na[k] = true;
  }

  return { answers, na };
}
