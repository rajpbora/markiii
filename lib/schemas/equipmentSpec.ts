// The canonical EquipmentSpec (playbook §5). This is the single source of truth
// the SME locks at the verification gate; every generated document reads from it.
//
// Plain TS + a hand-written validator (same pattern as lib/agents/rulebook.ts —
// no zod dependency). The same field list drives three things: the UI grid, the
// `extract_spec` tool's JSON schema, and validation/normalization of whatever the
// model (or the cached fixture) returns. Keep them in sync by deriving from
// EQUIPMENT_SPEC_FIELDS.

/** A spec value is a string, a number, or null when unknown / not yet supplied. */
export type SpecValue = string | number | null;

/**
 * The flat spec object. As of the multi-equipment refactor the field SET is no
 * longer fixed to a tablet press — it is supplied per equipment by the LLM
 * `QualificationProfile` (lib/schemas/qualificationProfile.ts). So the spec is a
 * dynamic map keyed by whatever fields that profile declares. EQUIPMENT_SPEC_FIELDS
 * below is the DEFAULT/fallback field list (the original tablet-press set) used
 * when no profile is present, so existing callers keep working unchanged.
 */
export type EquipmentSpec = Record<string, SpecValue>;

export type SpecFieldKey = string;

/** Per-field provenance — playbook models this as a parallel array. */
export interface SourceRef {
  field: SpecFieldKey;
  brochure_url: string;
  page?: number | string;
}

/** Follow-up the discoverer asks when the model/config is ambiguous. */
export interface Disambiguation {
  question: string;
  options: string[];
  resolved?: string | null;
}

/**
 * Working state of a field at the SME gate. Drives the field's affordance:
 *  - extracted: pulled from the brochure, awaiting confirm (tinted, has citation)
 *  - confirmed: SME accepted the extracted value as-is
 *  - edited:    SME changed the value
 *  - unknown:   SME marked it unknown -> renders [NEEDS SME REVIEW]
 */
export type SpecFieldStatus = "extracted" | "confirmed" | "edited" | "unknown";

export type SpecFieldStatusMap = Record<string, SpecFieldStatus>;

/** The full payload persisted per run (draft, then locked). */
export interface SpecPayload {
  spec: EquipmentSpec;
  source_refs: SourceRef[];
  disambiguation: Disambiguation | null;
  brochure_url: string | null;
  field_status?: SpecFieldStatusMap;
}

export const NEEDS_SME_REVIEW = "[NEEDS SME REVIEW]";

// ── Field metadata: order + grouping (groups map to URS sections) ──────────────
// Groups are free-form strings so a profile can introduce equipment-specific
// sections. The known/default groups have friendly labels in SPEC_GROUP_LABELS;
// anything else falls back to the group key via specGroupLabel().
export type SpecGroup = string;

export interface SpecFieldMeta {
  key: SpecFieldKey;
  label: string;
  group: SpecGroup;
  kind: "text" | "number";
  unit?: string;
}

export const SPEC_GROUP_LABELS: Record<string, string> = {
  identification: "Identification",
  tooling: "Turret & tooling",
  compression: "Compression force",
  capacity: "Capacity & output",
  controls: "Controls & automation",
  safety: "Safety & containment",
  utilities: "Utilities & environment",
  materials: "Materials of construction",
  dimensions: "Dimensions & weight",
  certifications: "Regulatory & certifications",
};

/** Friendly label for a group, falling back to a title-cased key for dynamic groups. */
export function specGroupLabel(group: string): string {
  if (SPEC_GROUP_LABELS[group]) return SPEC_GROUP_LABELS[group];
  return group
    .split(/[_\s]+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Ordered field list — the spine the UI grid and JSON schema both derive from. */
export const EQUIPMENT_SPEC_FIELDS: SpecFieldMeta[] = [
  { key: "manufacturer", label: "Manufacturer", group: "identification", kind: "text" },
  { key: "model", label: "Model", group: "identification", kind: "text" },
  { key: "series", label: "Series", group: "identification", kind: "text" },
  { key: "distributor", label: "Distributor", group: "identification", kind: "text" },
  { key: "stations", label: "Stations", group: "tooling", kind: "number" },
  { key: "tooling_type", label: "Tooling type", group: "tooling", kind: "text" },
  { key: "compression_pre_kN", label: "Pre-compression force", group: "compression", kind: "number", unit: "kN" },
  { key: "compression_main_kN", label: "Main compression force", group: "compression", kind: "number", unit: "kN" },
  { key: "max_tablet_diameter_mm", label: "Max tablet diameter", group: "capacity", kind: "number", unit: "mm" },
  { key: "max_tablet_thickness_mm", label: "Max tablet thickness", group: "capacity", kind: "number", unit: "mm" },
  { key: "max_fill_depth_mm", label: "Max fill depth", group: "capacity", kind: "number", unit: "mm" },
  { key: "max_output_tph", label: "Max output", group: "capacity", kind: "number", unit: "tablets/h" },
  { key: "hmi", label: "HMI / control system", group: "controls", kind: "text" },
  { key: "automatic_weight_control", label: "Automatic weight control", group: "controls", kind: "text" },
  { key: "dust_containment", label: "Dust containment", group: "safety", kind: "text" },
  { key: "lubrication", label: "Lubrication", group: "safety", kind: "text" },
  { key: "safety_features", label: "Safety features", group: "safety", kind: "text" },
  { key: "electrical_supply", label: "Electrical supply", group: "utilities", kind: "text" },
  { key: "compressed_air", label: "Compressed air", group: "utilities", kind: "text" },
  { key: "exhaust", label: "Exhaust / dust extraction", group: "utilities", kind: "text" },
  { key: "product_contact_material", label: "Product-contact material", group: "materials", kind: "text" },
  { key: "dimensions_LxWxH_mm", label: "Dimensions (L×W×H)", group: "dimensions", kind: "text", unit: "mm" },
  { key: "weight_kg", label: "Weight", group: "dimensions", kind: "number", unit: "kg" },
  { key: "certifications", label: "Certifications", group: "certifications", kind: "text" },
];

const FIELD_KEYS: SpecFieldKey[] = EQUIPMENT_SPEC_FIELDS.map((f) => f.key);
const FIELD_KEY_SET = new Set<string>(FIELD_KEYS);

/** Empty spec with every field null — the floor the validator builds onto. */
export function emptySpec(fields: SpecFieldMeta[] = EQUIPMENT_SPEC_FIELDS): EquipmentSpec {
  const spec: EquipmentSpec = {};
  for (const f of fields) spec[f.key] = null;
  return spec;
}

// ── JSON schema for the Anthropic `extract_spec` tool ──────────────────────────
// Non-strict tool input schema (a guide for the model, validated again on our side
// by validateEquipmentSpec). Numeric fields are typed number, the rest string; all
// optional so the model omits — rather than fabricates — anything the brochure
// doesn't state. source_refs carries provenance; disambiguation lets it ask first.
export function buildSpecJsonSchema(fields: SpecFieldMeta[] = EQUIPMENT_SPEC_FIELDS) {
  const properties: Record<string, unknown> = {};
  const keys = fields.map((f) => f.key);
  for (const f of fields) {
    properties[f.key] = {
      type: f.kind === "number" ? "number" : "string",
      description:
        `${f.label}${f.unit ? ` (${f.unit})` : ""}. Omit if the datasheet does not state it — never guess.`,
    };
  }
  return {
    type: "object" as const,
    properties: {
      ...properties,
      source_refs: {
        type: "array",
        description:
          "Provenance for each field you filled, citing the datasheet page.",
        items: {
          type: "object",
          properties: {
            field: { type: "string", enum: keys },
            brochure_url: { type: "string" },
            page: { type: "string" },
          },
          required: ["field", "brochure_url"],
        },
      },
      disambiguation: {
        type: "object",
        description:
          "Set ONLY when the equipment model/configuration is ambiguous (e.g. which model variant, capacity, options). Ask one targeted question instead of guessing.",
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
        },
        required: ["question", "options"],
      },
    },
  };
}

export const EQUIPMENT_SPEC_JSON_SCHEMA = buildSpecJsonSchema();

// ── Validation / normalization ─────────────────────────────────────────────────
function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function coerceValue(raw: unknown, kind: "text" | "number"): SpecValue {
  if (raw === null || raw === undefined || raw === "") return null;
  if (kind === "number") {
    const n = typeof raw === "number" ? raw : Number(String(raw).replace(/[, ]/g, ""));
    return Number.isFinite(n) ? n : String(raw); // keep odd strings (e.g. "10–80") visible
  }
  return typeof raw === "string" ? raw : String(raw);
}

/**
 * Normalize whatever the model / fixture returned into a known-good SpecPayload:
 * whitelist keys, coerce types, keep only source_refs that point at real fields.
 * Tolerant by design — extraction output is never trusted verbatim.
 */
export function validateEquipmentSpec(
  raw: unknown,
  fields: SpecFieldMeta[] = EQUIPMENT_SPEC_FIELDS,
): SpecPayload {
  const obj = isObject(raw) ? raw : {};
  // Some callers nest the spec under `spec` (the fixture does); accept both shapes.
  const flat = isObject(obj.spec) ? (obj.spec as Record<string, unknown>) : obj;
  const keySet = new Set<string>(fields.map((f) => f.key));

  const spec = emptySpec(fields);
  for (const f of fields) {
    if (f.key in flat) spec[f.key] = coerceValue(flat[f.key], f.kind);
  }

  const rawRefs = Array.isArray(obj.source_refs) ? obj.source_refs : [];
  const source_refs: SourceRef[] = [];
  for (const r of rawRefs) {
    if (!isObject(r)) continue;
    const field = String(r.field ?? "");
    if (!keySet.has(field)) continue;
    if (typeof r.brochure_url !== "string" || !r.brochure_url) continue;
    source_refs.push({
      field: field as SpecFieldKey,
      brochure_url: r.brochure_url,
      page: typeof r.page === "number" || typeof r.page === "string" ? r.page : undefined,
    });
  }

  let disambiguation: Disambiguation | null = null;
  const d = obj.disambiguation;
  if (isObject(d) && typeof d.question === "string" && Array.isArray(d.options)) {
    const options = d.options.filter((o): o is string => typeof o === "string");
    if (d.question && options.length > 0) {
      disambiguation = {
        question: d.question,
        options,
        resolved: typeof d.resolved === "string" ? d.resolved : null,
      };
    }
  }

  const brochure_url =
    typeof obj.brochure_url === "string"
      ? obj.brochure_url
      : source_refs[0]?.brochure_url ?? null;

  return { spec, source_refs, disambiguation, brochure_url };
}

/** Derive the initial per-field status overlay from an extracted payload. */
export function deriveFieldStatus(
  payload: SpecPayload,
  fields: SpecFieldMeta[] = EQUIPMENT_SPEC_FIELDS,
): SpecFieldStatusMap {
  const cited = new Set(payload.source_refs.map((r) => r.field));
  const status = {} as SpecFieldStatusMap;
  for (const f of fields) {
    const v = payload.spec[f.key];
    if (v === null) status[f.key] = "unknown";
    else status[f.key] = cited.has(f.key) ? "extracted" : "edited";
  }
  return status;
}
