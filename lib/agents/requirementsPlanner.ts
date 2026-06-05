import type { Activity } from "./rulebook.types";
import type { RequiredDoc } from "./router";
import { hasNebiusEnv, nebiusToolCall, NEBIUS_MODEL_FAST } from "../clients/nebius";

// Required-document intelligence (golden-rule-1 waived per product direction): for a
// given equipment type, determine the FULL set of qualification documents it genuinely
// requires per GAMP 5 / EU GMP Annex 15 / 21 CFR Part 11/211. We DRAFT only the Core-6;
// everything else is surfaced as "Required · Coming soon" and skipped. Results are
// cached in Supabase (table equipment_requirements) — never in the repo.

/** The six we actually draft — used to split "coming soon" extras out of the full set. */
export const CORE_SIX_CODES = new Set(["urs", "iq", "oq", "pq", "rtm", "vsr"]);

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    documents: {
      type: "array",
      description:
        "The full set of qualification documents this equipment requires, canonical first.",
      items: {
        type: "object",
        properties: {
          code: {
            type: "string",
            description:
              "Short lowercase slug: urs, dq, iq, oq, pq, csv, rtm, vsr, cal, fat, sat, etc.",
          },
          name: { type: "string", description: "Full document name." },
          draftable: {
            type: "boolean",
            description: "True only for the canonical six: urs, iq, oq, pq, rtm, vsr.",
          },
          rationale: {
            type: "string",
            description: "One sentence: why THIS equipment needs this document.",
          },
          standard_ref: {
            type: "string",
            description: "Governing standard, e.g. 'EU GMP Annex 11' or '21 CFR 211.68'.",
          },
        },
        required: ["code", "name", "rationale"],
        additionalProperties: false,
      },
    },
  },
  required: ["documents"],
  additionalProperties: false,
} as const;

function systemPrompt(): string {
  return (
    "You are a senior pharmaceutical commissioning & qualification (C&Q) expert. " +
    "Given an equipment type, list the COMPLETE set of qualification/validation documents " +
    "it genuinely requires under GAMP 5 (2nd Ed), ASTM E2500-25, EU GMP Annex 15 (and " +
    "Annex 11 for computerised systems), and 21 CFR 210/211 + Part 11. " +
    "Always include URS, IQ, OQ, PQ, RTM, and VSR (mark draftable=true for these six). " +
    "Add DQ, and any equipment-specific documents that genuinely apply — e.g. CSV for " +
    "PLC/HMI-controlled or data-integrity-relevant systems; Calibration for instruments " +
    "with critical measurements; FAT/SAT where vendor acceptance is standard — each marked " +
    "draftable=false. Be specific to the equipment; do not pad. Give a one-sentence " +
    "rationale and a governing standard reference per document."
  );
}

function normalize(raw: Record<string, unknown>): RequiredDoc[] {
  const docs = Array.isArray(raw.documents) ? raw.documents : [];
  const out: RequiredDoc[] = [];
  const seen = new Set<string>();
  for (const d of docs) {
    if (!d || typeof d !== "object") continue;
    const r = d as Record<string, unknown>;
    const code = typeof r.code === "string" ? r.code.trim().toLowerCase() : "";
    const name = typeof r.name === "string" ? r.name.trim() : "";
    if (!code || !name || seen.has(code)) continue;
    seen.add(code);
    out.push({
      code,
      name,
      draftable: typeof r.draftable === "boolean" ? r.draftable : CORE_SIX_CODES.has(code),
      rationale: typeof r.rationale === "string" ? r.rationale.trim() : "",
      standardRef:
        typeof r.standard_ref === "string" && r.standard_ref.trim()
          ? r.standard_ref.trim()
          : undefined,
    });
  }
  return out;
}

/**
 * Live planner (Nebius FAST). Returns the full required-document set for an equipment
 * type. Throws on timeout/parse failure — callers fall back to the rulebook deferred set.
 */
export async function planRequiredDocuments(
  equipmentType: string,
  label: string,
  intakeText?: string,
): Promise<RequiredDoc[]> {
  if (!hasNebiusEnv()) {
    throw new Error("planRequiredDocuments: NEBIUS_API_KEY missing");
  }
  const user =
    `Equipment type: ${equipmentType}\n` +
    `Equipment label: ${label}\n` +
    (intakeText ? `Intake note: ${intakeText}\n` : "") +
    "List every qualification document this equipment requires.";
  const raw = await nebiusToolCall({
    model: NEBIUS_MODEL_FAST,
    system: systemPrompt(),
    user,
    toolName: "emit_required_documents",
    parameters: PLAN_SCHEMA as unknown as Record<string, unknown>,
    timeoutMs: 30_000,
    temperature: 0.1,
  });
  const docs = normalize(raw);
  if (docs.length === 0) {
    throw new Error("planRequiredDocuments: model returned no documents");
  }
  return docs;
}

/**
 * Offline fallback: map a rulebook activity's deferred (non-mvp) docs into RequiredDoc[]
 * so the "Required · Coming soon" section is never empty even without Nebius.
 */
export function rulebookDeferredAsRequired(activity: Activity): RequiredDoc[] {
  return activity.documents
    .filter((d) => !d.mvp)
    .map((d) => ({
      code: d.id,
      name: d.name,
      draftable: false,
      rationale: "Modeled in the rulebook dependency graph; drafting deferred.",
      standardRef: undefined,
    }));
}

/** The "coming soon" subset: everything required that we do not draft (non-Core-6). */
export function comingSoonDocs(docs: RequiredDoc[]): RequiredDoc[] {
  return docs.filter((d) => !CORE_SIX_CODES.has(d.code));
}
