// The compliance review (M7) — a required-items checklist + a short regulatory-notes
// panel, produced per document by lib/agents/reviewer.ts (LLM-driven, MODEL_FAST).
//
// The reviewer judges a generated document against the structural expectations of
// GAMP 5 (2nd Ed) / ASTM E2500-25 / EU GMP Annex 15: each checked item is marked
// present / missing / needs_sme_review, with a short evidence `detail` and the relevant
// standard clause in `reference`. The `regulatory_notes` prose panel flags 21 CFR Part 11
// for the deferred control-system/CSV/data-integrity work.
//
// Golden rule #6: the reviewer grounds every verdict on the supplied document and never
// invents requirements. As with the other schemas, model output is never trusted verbatim
// — statuses are coerced to the enum and the summary counts are recomputed in code.
//
// Authoring pattern mirrors urs.ts / vsr.ts: TS interface + JSON-schema builder for the
// forced `emit_review` tool + a tolerant validator.

import { asString, isObject } from "./normalize";
import type { GeneratedDocId } from "./document";

export type ItemStatus = "present" | "missing" | "needs_sme_review";

export const ITEM_STATUSES: ItemStatus[] = ["present", "missing", "needs_sme_review"];

/** One checked expectation from the standards rubric. */
export interface RequiredItem {
  section: string; // grouping, e.g. "Structure" | "Traceability" | "Acceptance criteria"
  requirement: string; // the expectation, human-readable
  status: ItemStatus;
  detail: string; // short evidence, e.g. "8/9 test cases carry urs_trace"
  reference: string; // "GAMP 5 §D7" | "ASTM E2500-25 §7.3" | "EU GMP Annex 15 §3.x"
}

export interface ComplianceReview {
  docId: GeneratedDocId;
  required_items: RequiredItem[];
  regulatory_notes: string; // short prose; flags 21 CFR Part 11 for the deferred CSV branch
  summary: { present: number; missing: number; needs_sme_review: number };
}

// ── JSON schema for the forced `emit_review` tool ──────────────────────────────────
export function buildComplianceJsonSchema() {
  return {
    type: "object" as const,
    properties: {
      required_items: {
        type: "array",
        description:
          "The required-items checklist. One entry per structural expectation the standards " +
          "place on this document type. Judge ONLY against the supplied document.",
        items: {
          type: "object",
          properties: {
            section: {
              type: "string",
              description: "Grouping, e.g. Structure, Traceability, Acceptance criteria.",
            },
            requirement: {
              type: "string",
              description: "The checked expectation, e.g. 'Every test case has an objective acceptance criterion'.",
            },
            status: {
              type: "string",
              enum: [...ITEM_STATUSES],
              description:
                "present (the document satisfies it), missing (absent and required), or " +
                "needs_sme_review (present but carries a [GAP: …] / [NEEDS SME REVIEW] marker or requires SME confirmation).",
            },
            detail: {
              type: "string",
              description: "Short evidence drawn from the document, e.g. '8/9 test cases carry urs_trace'.",
            },
            reference: {
              type: "string",
              description: "The standard clause this item maps to, e.g. 'GAMP 5 §D7', 'ASTM E2500-25 §7.3', 'EU GMP Annex 15 §3.5'.",
            },
          },
          required: ["section", "requirement", "status", "detail", "reference"],
        },
      },
      regulatory_notes: {
        type: "string",
        description:
          "A short prose panel (2–4 sentences) summarising regulatory posture and outstanding " +
          "items. Flag 21 CFR Part 11 for the deferred control-system / CSV / data-integrity work.",
      },
    },
    required: ["required_items", "regulatory_notes"],
  };
}

// ── Validation / normalization ─────────────────────────────────────────────────────
const STATUS_SET = new Set<string>(ITEM_STATUSES);

function normalizeItem(raw: unknown): RequiredItem {
  const o = isObject(raw) ? raw : {};
  const status = asString(o.status);
  return {
    section: asString(o.section) || "General",
    requirement: asString(o.requirement),
    // Unknown / unexpected statuses fall back to needs_sme_review — never silently "present".
    status: (STATUS_SET.has(status) ? status : "needs_sme_review") as ItemStatus,
    detail: asString(o.detail),
    reference: asString(o.reference),
  };
}

/**
 * Normalize model output into a known-good ComplianceReview. Drops items with no
 * requirement text and RECOMPUTES the summary from the items — the counts are never
 * trusted from the model (golden rule: model output is coerced, never authoritative).
 */
export function validateComplianceReview(
  docId: GeneratedDocId,
  raw: unknown,
): ComplianceReview {
  const o = isObject(raw) ? raw : {};
  const items = (Array.isArray(o.required_items) ? o.required_items : [])
    .map(normalizeItem)
    .filter((i) => i.requirement.length > 0);
  const summary = { present: 0, missing: 0, needs_sme_review: 0 };
  for (const i of items) summary[i.status]++;
  return {
    docId,
    required_items: items,
    regulatory_notes: asString(o.regulatory_notes),
    summary,
  };
}
