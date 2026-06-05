// The per-equipment QualificationProfile — the heart of the LLM-driven equipment
// generalization (playbook: "generic to any equipment"). After the EquipmentSpec is
// extracted, the profiler agent (lib/agents/profiler.ts) infers, for THIS specific
// equipment, the spec fields worth confirming, the site/operational gap questions,
// and the IQ/OQ/PQ test items — replacing the formerly hardcoded tablet-press
// constants (IQ_TEST_ITEMS / OQ_TEST_ITEMS / PQ_TEST_ITEMS, EQUIPMENT_SPEC_FIELDS,
// tablet-specific GAP_FIELDS).
//
// GOLDEN RULE: this only supplies field/question/test-item CONTENT. The rulebook
// (data/rulebook.json) still decides WHICH documents are produced and in WHAT ORDER.
//
// Plain TS + a tolerant hand-written validator, mirroring the other schemas. The
// profile is persisted to qualification_profiles and cached to a fixture for the
// offline demo.

import type { DocId } from "../agents/rulebook.types";
import {
  EQUIPMENT_SPEC_FIELDS,
  type SpecFieldMeta,
} from "./equipmentSpec";
import {
  GAP_FIELDS,
  type GapFieldKind,
  type GapFieldMeta,
} from "./gaps";

export interface QualificationProfile {
  /** Inferred equipment class, e.g. "rotary tablet press", "lyophilizer". */
  equipment_type: string;
  /** Dynamic replacement for EQUIPMENT_SPEC_FIELDS (the SME confirmation grid). */
  spec_fields: SpecFieldMeta[];
  /** Dynamic replacement for the tablet-specific GAP_FIELDS catalog. */
  gap_questions: GapFieldMeta[];
  /** Test-item checklists fed to the IQ/OQ/PQ drafter prompts. */
  iq_items: string[];
  oq_items: string[];
  pq_items: string[];
}

const SPEC_KINDS = new Set(["text", "number"]);
const GAP_KINDS = new Set<GapFieldKind>(["text", "textarea", "select"]);
const DOC_IDS = new Set<DocId>(["urs", "iq", "oq", "pq", "rtm", "vsr", "dq", "csv"]);

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
}

function asStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v === "string" && v.trim()) out.push(v.trim());
  }
  return out;
}

function normalizeSpecFields(raw: unknown): SpecFieldMeta[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: SpecFieldMeta[] = [];
  for (const r of raw) {
    if (!isObject(r)) continue;
    const label = typeof r.label === "string" ? r.label.trim() : "";
    const keyRaw = typeof r.key === "string" && r.key.trim() ? r.key.trim() : slug(label);
    if (!keyRaw || !label || seen.has(keyRaw)) continue;
    seen.add(keyRaw);
    const kind = SPEC_KINDS.has(String(r.kind)) ? (r.kind as "text" | "number") : "text";
    out.push({
      key: keyRaw,
      label,
      group: typeof r.group === "string" && r.group.trim() ? slug(r.group) : "identification",
      kind,
      unit: typeof r.unit === "string" && r.unit.trim() ? r.unit.trim() : undefined,
    });
  }
  return out;
}

function normalizeGapQuestions(raw: unknown): GapFieldMeta[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: GapFieldMeta[] = [];
  for (const r of raw) {
    if (!isObject(r)) continue;
    const label = typeof r.label === "string" ? r.label.trim() : "";
    const keyRaw = typeof r.key === "string" && r.key.trim() ? r.key.trim() : slug(label);
    if (!keyRaw || !label || seen.has(keyRaw)) continue;
    seen.add(keyRaw);
    const kind = GAP_KINDS.has(r.kind as GapFieldKind) ? (r.kind as GapFieldKind) : "text";
    const consumedRaw = Array.isArray(r.consumedBy) ? r.consumedBy : [];
    const consumedBy = consumedRaw
      .filter((d): d is DocId => typeof d === "string" && DOC_IDS.has(d as DocId));
    out.push({
      key: keyRaw,
      label,
      group: typeof r.group === "string" && r.group.trim() ? (slug(r.group) as GapFieldMeta["group"]) : "utilities",
      kind,
      unit: typeof r.unit === "string" && r.unit.trim() ? r.unit.trim() : undefined,
      placeholder: typeof r.placeholder === "string" ? r.placeholder : undefined,
      options: kind === "select" ? asStringList(r.options) : undefined,
      consumedBy: consumedBy.length ? consumedBy : (["urs"] as DocId[]),
      help: typeof r.help === "string" ? r.help : undefined,
    });
  }
  return out;
}

/**
 * Normalize raw profiler/fixture output into a known-good QualificationProfile.
 * Tolerant by design — never trusts LLM output verbatim. Falls back to the default
 * tablet-press lists for any section the model left empty, so a degraded profile
 * still produces a usable document set.
 */
export function validateQualificationProfile(raw: unknown): QualificationProfile {
  const obj = isObject(raw) ? raw : {};
  const equipment_type =
    typeof obj.equipment_type === "string" && obj.equipment_type.trim()
      ? obj.equipment_type.trim()
      : "equipment";

  const spec_fields = normalizeSpecFields(obj.spec_fields);
  const gap_questions = normalizeGapQuestions(obj.gap_questions);
  const iq_items = asStringList(obj.iq_items);
  const oq_items = asStringList(obj.oq_items);
  const pq_items = asStringList(obj.pq_items);

  return {
    equipment_type,
    spec_fields: spec_fields.length ? spec_fields : EQUIPMENT_SPEC_FIELDS,
    gap_questions: gap_questions.length ? gap_questions : GAP_FIELDS,
    iq_items,
    oq_items,
    pq_items,
  };
}

/** JSON Schema for the profiler's forced `emit_profile` tool call. */
export function buildQualificationProfileJsonSchema() {
  const specFieldItem = {
    type: "object",
    properties: {
      key: { type: "string", description: "snake_case identifier" },
      label: { type: "string" },
      group: { type: "string", description: "section name, e.g. identification, capacity, utilities, safety" },
      kind: { type: "string", enum: ["text", "number"] },
      unit: { type: "string" },
    },
    required: ["label", "kind"],
  };
  const gapItem = {
    type: "object",
    properties: {
      key: { type: "string" },
      label: { type: "string" },
      group: {
        type: "string",
        description: "one of: utilities, materials, pq_recipe, acceptance, environment, sops",
      },
      kind: { type: "string", enum: ["text", "textarea", "select"] },
      unit: { type: "string" },
      placeholder: { type: "string" },
      options: { type: "array", items: { type: "string" } },
      consumedBy: {
        type: "array",
        items: { type: "string", enum: ["urs", "iq", "oq", "pq"] },
        description: "which documents will use this site/operational input",
      },
      help: { type: "string" },
    },
    required: ["label", "kind", "consumedBy"],
  };
  return {
    type: "object" as const,
    properties: {
      equipment_type: {
        type: "string",
        description: "the equipment class, e.g. 'rotary tablet press', 'lyophilizer', 'autoclave'",
      },
      spec_fields: {
        type: "array",
        description:
          "the equipment specification fields an SME should confirm for THIS equipment (identification, capacity, controls, safety, utilities, materials, dimensions, certifications as relevant)",
        items: specFieldItem,
      },
      gap_questions: {
        type: "array",
        description:
          "site-specific / operational inputs a datasheet can never supply (utilities provisioning, materials, PQ recipe & batch params, product-spec acceptance criteria, facility environment, SOP refs) — tailored to this equipment",
        items: gapItem,
      },
      iq_items: {
        type: "array",
        items: { type: "string" },
        description: "Installation Qualification verification items relevant to this equipment",
      },
      oq_items: {
        type: "array",
        items: { type: "string" },
        description: "Operational Qualification functional-challenge items across this equipment's operating ranges",
      },
      pq_items: {
        type: "array",
        items: { type: "string" },
        description: "Performance Qualification items — what to measure under production conditions for this equipment",
      },
    },
    required: ["equipment_type", "spec_fields", "gap_questions", "iq_items", "oq_items", "pq_items"],
  };
}

export const QUALIFICATION_PROFILE_JSON_SCHEMA = buildQualificationProfileJsonSchema();
