// The User Requirement Specification (URS) — the parent document (playbook §4).
//
// Golden rule #3: URS requirements are emitted as { id, text, category, criticality }.
// Each requirement carries a citation (brochure page or regulation) or a [GAP: …] /
// [NEEDS SME REVIEW] marker — never a fabricated requirement (golden rule #6). The
// stable URS-NNN IDs are what the IQ/OQ/PQ test cases trace back to and what the M5
// RTM links on.
//
// Authoring pattern mirrors equipmentSpec.ts: TS interface + JSON-schema builder for
// the `emit_document` tool + a tolerant validator that renumbers IDs deterministically.

import { renumberIds, asString, isObject } from "./normalize";

export type Criticality = "Critical" | "Non-critical";

/** The URS sections (playbook §4 categories 3–11). The category drives QRM + grouping. */
export const URS_CATEGORIES = [
  "Operational",
  "Functional",
  "Performance",
  "Safety & EHS",
  "Materials of Construction",
  "Utilities & Environment",
  "Regulatory & Data Integrity",
  "Documentation & Training",
  "Acceptance",
] as const;

export type UrsCategory = (typeof URS_CATEGORIES)[number];

export interface UrsRequirement {
  id: string; // URS-001 …, renumbered deterministically
  text: string;
  category: UrsCategory;
  criticality: Criticality;
  source: string; // <source: brochure p.X> | <source: 21 CFR 211.63> | [GAP: …]
}

export interface UrsDocument {
  title: string;
  purpose: string; // system-generated narrative
  system_description: string; // system-generated, grounded in the locked spec
  requirements: UrsRequirement[];
}

// ── JSON schema for the `emit_document` tool ───────────────────────────────────────
export function buildUrsJsonSchema() {
  return {
    type: "object" as const,
    properties: {
      title: { type: "string", description: "URS title including the equipment model." },
      purpose: { type: "string", description: "Purpose & scope narrative (section 1)." },
      system_description: {
        type: "string",
        description: "System/equipment description grounded in the locked spec (section 2).",
      },
      requirements: {
        type: "array",
        description:
          "The requirements. One entry per discrete requirement. IDs like URS-001 " +
          "(they will be renumbered). Span the categories where the equipment warrants it.",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "e.g. URS-001" },
            text: { type: "string", description: "The requirement statement." },
            category: {
              type: "string",
              enum: [...URS_CATEGORIES],
              description: "Which URS section the requirement belongs to.",
            },
            criticality: {
              type: "string",
              enum: ["Critical", "Non-critical"],
              description: "Critical drives QRM and what must be verified downstream.",
            },
            source: {
              type: "string",
              description:
                "Citation: <source: brochure p.X> or <source: 21 CFR 211.63>, or [GAP: …] / [NEEDS SME REVIEW] when site/SME input is required.",
            },
          },
          required: ["text", "category", "criticality", "source"],
        },
      },
    },
    required: ["title", "requirements"],
  };
}

// ── Validation / normalization ─────────────────────────────────────────────────────
const CATEGORY_SET = new Set<string>(URS_CATEGORIES);

function normalizeRequirement(raw: unknown): UrsRequirement {
  const o = isObject(raw) ? raw : {};
  const category = asString(o.category);
  const criticality = asString(o.criticality);
  return {
    id: "", // assigned by renumberIds below
    text: asString(o.text),
    category: (CATEGORY_SET.has(category) ? category : "Functional") as UrsCategory,
    criticality: criticality === "Critical" ? "Critical" : "Non-critical",
    source: asString(o.source),
  };
}

/** Normalize model output into a known-good UrsDocument with stable URS-NNN IDs. */
export function validateUrs(raw: unknown): UrsDocument {
  const o = isObject(raw) ? raw : {};
  const rawReqs = Array.isArray(o.requirements) ? o.requirements : [];
  const requirements = renumberIds(rawReqs.map(normalizeRequirement), "URS");
  return {
    title: asString(o.title) || "User Requirement Specification",
    purpose: asString(o.purpose),
    system_description: asString(o.system_description),
    requirements,
  };
}
