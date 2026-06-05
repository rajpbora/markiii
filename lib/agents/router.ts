import type { Activity, DocId } from "./rulebook.types";
import { loadRulebook } from "./rulebook";
import { buildDag, type DagEdge } from "../workflow/dag";
import { hasNebiusEnv, nebiusToolCall, NEBIUS_MODEL_FAST } from "../clients/nebius";

// LAYERED router. Free text -> activity key -> the rulebook's fixed doc set + DAG.
//   1. Deterministic substring match (fast, offline, demo-reliable — Sejong path).
//   2. AI classification on Nebius FAST when (1) misses (recognizes ANY equipment).
//   3. Generic fallback to the single pharma activity when Nebius is down.
// The rulebook still owns WHICH docs we DRAFT + their order; the AI only classifies
// intent and extracts the equipment. The broader "also required" picture (docs beyond
// the Core-6) is filled in downstream by lib/agents/requirementsPlanner.ts.

export interface RoutedDocument {
  id: DocId;
  name: string;
  template: string;
  dependsOn: DocId[];
  isMvp: boolean; // Core-6 if true; deferred/greyed if false
  isDerived: boolean; // RTM
  isTerminal: boolean; // VSR
  isDeferred: boolean; // DQ, CSV
}

/** A qualification document this equipment requires but that we do NOT draft yet. */
export interface RequiredDoc {
  code: string; // short slug, e.g. "csv", "cal", "fat"
  name: string; // "Computer System Validation"
  draftable: boolean; // false for "coming soon" rows
  rationale: string; // why this equipment needs it
  standardRef?: string; // e.g. "EU GMP Annex 11"
}

/** What the AI (or the client) resolved the intake to be about. */
export interface ExtractedEquipment {
  label: string;
  manufacturer?: string;
  model?: string;
  equipmentType?: string; // normalized category, e.g. "lyophilizer"
}

export type MatchMethod = "deterministic" | "ai" | "fallback" | "none";

export interface RoutingResult {
  matched: boolean;
  activityKey: string | null;
  activityLabel: string | null;
  standards: string[];
  matchedTriggers: string[]; // which trigger strings fired (provenance / debug)
  documents: RoutedDocument[]; // topologically ordered, mvp + deferred flagged
  edges: DagEdge[];
  matchMethod: MatchMethod;
  extractedEquipment: ExtractedEquipment | null;
  additionalRequired: RequiredDoc[]; // "Required · Coming soon" — display-only, skipped
}

function noMatch(): RoutingResult {
  return {
    matched: false,
    activityKey: null,
    activityLabel: null,
    standards: [],
    matchedTriggers: [],
    documents: [],
    edges: [],
    matchMethod: "none",
    extractedEquipment: null,
    additionalRequired: [],
  };
}

/** Build the routed doc set + DAG from a rulebook activity (shared by every path). */
function routedFromActivity(activity: Activity): {
  documents: RoutedDocument[];
  edges: DagEdge[];
} {
  const dag = buildDag(activity.documents);
  const byId = new Map(activity.documents.map((d) => [d.id, d] as const));
  const documents: RoutedDocument[] = dag.order.map((id) => {
    const node = dag.nodes.get(id)!;
    const doc = byId.get(id)!;
    return {
      id: node.id,
      name: node.name,
      template: doc.template,
      dependsOn: node.dependsOn,
      isMvp: node.isMvp,
      isDerived: node.isDerived,
      isTerminal: node.isTerminal,
      isDeferred: node.isDeferred,
    };
  });
  return { documents, edges: dag.edges };
}

/**
 * Pure deterministic core (used by the async wrapper and by unit tests). Lowercased
 * substring match of `freeText` against each activity's triggers; the first activity
 * with >=1 hit wins.
 */
export function routeActivityWith(
  freeText: string,
  activities: Activity[],
): RoutingResult {
  const hay = freeText.toLowerCase();
  for (const activity of activities) {
    const matchedTriggers = activity.triggers.filter((t) =>
      hay.includes(t.toLowerCase()),
    );
    if (matchedTriggers.length === 0) continue;

    const { documents, edges } = routedFromActivity(activity);
    return {
      matched: true,
      activityKey: activity.key,
      activityLabel: activity.label,
      standards: activity.standards,
      matchedTriggers,
      documents,
      edges,
      matchMethod: "deterministic",
      extractedEquipment: null,
      additionalRequired: [],
    };
  }
  return noMatch();
}

// Heuristic for the offline generic fallback: does the text read like equipment
// intake? Keeps "what's the weather" from routing while letting unknown equipment
// names ("we just received a LyoBeta Mini for our lab") through when Nebius is down.
const EQUIPMENT_INTAKE_HINTS = [
  "received",
  "install",
  "commission",
  "qualif", // qualify / qualification
  "validat",
  "equipment",
  "instrument",
  "machine",
  "unit",
  "press",
  "dryer",
  "lyophil",
  "freeze",
  "mixer",
  "reactor",
  "bioreactor",
  "autoclave",
  "chromatograph",
  "hplc",
  "balance",
  "skid",
  "vessel",
  "filler",
  "coater",
  "granulator",
  "lab",
  "gmp",
];

export function looksLikeEquipmentIntake(freeText: string): boolean {
  const hay = freeText.toLowerCase();
  return EQUIPMENT_INTAKE_HINTS.some((h) => hay.includes(h));
}

export interface ActivityClassification {
  isEquipmentQualification: boolean;
  activityKey: string | null;
  equipment: ExtractedEquipment | null;
}

const CLASSIFY_SCHEMA = {
  type: "object",
  properties: {
    is_equipment_qualification: {
      type: "boolean",
      description:
        "True if the user is describing newly received/installed equipment that needs qualification.",
    },
    activity_key: {
      type: "string",
      description:
        "The rulebook activity key this maps to (currently only 'qualify_equipment'), or empty string if none.",
    },
    equipment_label: {
      type: "string",
      description: "Human label of the equipment, e.g. 'LyoBeta Mini'.",
    },
    manufacturer: { type: "string" },
    model: { type: "string" },
    equipment_type: {
      type: "string",
      description:
        "Normalized lowercase category, e.g. 'lyophilizer', 'rotary tablet press', 'autoclave'.",
    },
  },
  required: ["is_equipment_qualification"],
  additionalProperties: false,
} as const;

/**
 * AI classifier (Nebius FAST). Maps free-text intake to a rulebook activity key
 * (constrained to existing keys) and extracts the equipment. Throws on
 * timeout/parse failure; callers catch and fall back. Never invents a doc set.
 */
export async function classifyActivity(
  freeText: string,
  activities: Activity[],
): Promise<ActivityClassification> {
  const keys = activities.map((a) => a.key);
  const raw = await nebiusToolCall({
    model: NEBIUS_MODEL_FAST,
    system:
      "You are the intake router for a pharmaceutical equipment qualification platform. " +
      "Decide whether the user is describing newly received or installed equipment that " +
      "must be qualified, and if so which rulebook activity it maps to. " +
      `Valid activity keys: ${keys.join(", ")}. ` +
      "Extract the equipment label, manufacturer, model, and a normalized lowercase " +
      "equipment_type (category). If the message is unrelated to equipment qualification, " +
      "set is_equipment_qualification=false and leave activity_key empty.",
    user: freeText,
    toolName: "classify_intake",
    parameters: CLASSIFY_SCHEMA as unknown as Record<string, unknown>,
    timeoutMs: 15_000,
    temperature: 0,
  });

  const isQual = Boolean(raw.is_equipment_qualification);
  const keyRaw = typeof raw.activity_key === "string" ? raw.activity_key.trim() : "";
  const activityKey = keys.includes(keyRaw) ? keyRaw : isQual ? keys[0] ?? null : null;
  const label = typeof raw.equipment_label === "string" ? raw.equipment_label.trim() : "";
  const equipment: ExtractedEquipment | null = label
    ? {
        label,
        manufacturer:
          typeof raw.manufacturer === "string" && raw.manufacturer.trim()
            ? raw.manufacturer.trim()
            : undefined,
        model:
          typeof raw.model === "string" && raw.model.trim() ? raw.model.trim() : undefined,
        equipmentType:
          typeof raw.equipment_type === "string" && raw.equipment_type.trim()
            ? raw.equipment_type.trim().toLowerCase()
            : undefined,
      }
    : null;

  return { isEquipmentQualification: isQual, activityKey, equipment };
}

/**
 * Async wrapper used by the API route. Layered: deterministic → AI → generic fallback.
 * `additionalRequired` is filled in by the route handler (Supabase-first, then planner).
 */
export async function routeActivity(freeText: string): Promise<RoutingResult> {
  const rb = await loadRulebook();

  // 1. Deterministic substring match (offline, demo-reliable).
  const deterministic = routeActivityWith(freeText, rb.activities);
  if (deterministic.matched) return deterministic;

  // 2. AI classification for unknown equipment.
  if (hasNebiusEnv()) {
    try {
      const cls = await classifyActivity(freeText, rb.activities);
      if (cls.isEquipmentQualification && cls.activityKey) {
        const activity = rb.activities.find((a) => a.key === cls.activityKey);
        if (activity) {
          const { documents, edges } = routedFromActivity(activity);
          return {
            matched: true,
            activityKey: activity.key,
            activityLabel: activity.label,
            standards: activity.standards,
            matchedTriggers: [],
            documents,
            edges,
            matchMethod: "ai",
            extractedEquipment: cls.equipment,
            additionalRequired: [],
          };
        }
      }
      // Explicit off-domain verdict from the model → no match.
      if (!cls.isEquipmentQualification) return noMatch();
    } catch {
      // Fall through to the deterministic generic fallback.
    }
  }

  // 3. Generic fallback: single pharma activity, if the text reads like equipment intake.
  const fallback =
    rb.activities.find((a) => a.domain === "pharma_manufacturing") ?? rb.activities[0];
  if (fallback && looksLikeEquipmentIntake(freeText)) {
    const { documents, edges } = routedFromActivity(fallback);
    return {
      matched: true,
      activityKey: fallback.key,
      activityLabel: fallback.label,
      standards: fallback.standards,
      matchedTriggers: [],
      documents,
      edges,
      matchMethod: "fallback",
      extractedEquipment: null,
      additionalRequired: [],
    };
  }

  return noMatch();
}
