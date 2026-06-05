import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  hasNebiusEnv,
  nebiusToolCall,
  NEBIUS_MODEL_DRAFT,
} from "../clients/nebius";
import { EQUIPMENT_SPEC_FIELDS, type EquipmentSpec } from "../schemas/equipmentSpec";
import {
  QUALIFICATION_PROFILE_JSON_SCHEMA,
  validateQualificationProfile,
  type QualificationProfile,
} from "../schemas/qualificationProfile";
import { isSejongEquipment } from "./sejongDemo";

// Qualification-profile generation — the LLM step that makes the system generic to
// ANY equipment (playbook: "generic to any equipment"). After the EquipmentSpec is
// extracted, the profiler infers — for THIS specific equipment class — the spec
// fields an SME should confirm, the site/operational gap questions a datasheet can
// never supply, and the IQ/OQ/PQ test items appropriate to the equipment. This
// replaces the formerly hardcoded tablet-press constants (EQUIPMENT_SPEC_FIELDS,
// GAP_FIELDS, IQ/OQ/PQ_TEST_ITEMS).
//
// Same offline-reliability contract as discoverer.ts / drafter.ts (golden rule #7):
// a forced `emit_profile` tool call under a hard wall-clock budget, validated on our
// side, with a fixture write-through on live success and a fixture read-back on
// no-key / timeout / error, so the demo always completes and can run offline.
// Uses NEBIUS_MODEL_DRAFT.

const FIXTURE_PATH = join(
  process.cwd(),
  "data",
  "fixtures",
  "sejong-grc-profile.json",
);

const LIVE_BUDGET_MS = 90_000; // profile inference is opus-tier drafting

export interface ProfileInput {
  equipmentLabel: string;
  /** Normalized equipment class hint (e.g. "lyophilizer"), when known from routing. */
  equipmentType?: string;
  /** Extracted spec, when discovery has already run. Optional — the profile is now
   *  generated up front (from the equipment label/type) BEFORE discovery, so its
   *  spec_fields can shape the discovery extraction. */
  spec?: EquipmentSpec;
  intakeText?: string;
}

export interface ProfileResult {
  profile: QualificationProfile;
  source: "live" | "fixture";
}

const SYSTEM = `You are a senior pharmaceutical commissioning & qualification (C&Q) SME. Given a piece of newly received GMP manufacturing equipment and its extracted datasheet specification, produce a QUALIFICATION PROFILE tailored to THIS specific equipment class, grounded in GAMP 5 (2nd Ed, 2022), ASTM E2500-25 (risk-based C&Q), EU GMP Annex 15, and 21 CFR 210/211.

The profile drives a downstream document set (URS, IQ, OQ, PQ). You decide the CONTENT for this equipment — NOT the document set or order (a deterministic rulebook handles that). Produce:
- equipment_type: the equipment class (e.g. "rotary tablet press", "lyophilizer", "autoclave", "fluid-bed dryer"). Infer it from the label + spec; do NOT default to a tablet press.
- spec_fields: the specification fields an SME should confirm for THIS equipment — identification, capacity/output, controls/automation, safety/containment, utilities, materials of construction, dimensions, certifications, as relevant to the equipment class. Use snake_case keys, friendly labels, sensible groups and units.
- gap_questions: the site-specific / operational inputs a datasheet can never supply — site utility provisioning, materials, the PQ product/recipe & batch parameters, product-spec / USP acceptance criteria, facility environment, governing SOP references — tailored to this equipment. Each declares which documents consume it (consumedBy ⊆ {urs, iq, oq, pq}).
- iq_items / oq_items / pq_items: the test-item checklists fed to the IQ/OQ/PQ drafter. IQ = installation/utilities/documentation/components; OQ = functional challenges across the operating range incl. limits; PQ = performance under production conditions against acceptance criteria.

Make every item appropriate to the equipment class. NEVER invent regulatory requirements. Call the emit_profile tool exactly once with the structured profile.`;

function userMessage(input: ProfileInput): string {
  const hasSpec = input.spec && Object.values(input.spec).some((v) => v != null && v !== "");
  return (
    `Equipment: ${input.equipmentLabel}\n` +
    (input.equipmentType ? `Equipment class: ${input.equipmentType}\n` : "") +
    (input.intakeText ? `\nIntake notes: ${input.intakeText}\n` : "") +
    (hasSpec
      ? `\nExtracted equipment specification (the SME-confirmed source of truth so far):\n` +
        JSON.stringify(input.spec, null, 2)
      : `\n(The spec has not been extracted yet — infer the profile from the equipment class.)`) +
    `\n\nProduce the qualification profile for this equipment now via emit_profile.`
  );
}

/** Read the cached Sejong profile (offline fallback — Sejong demo ONLY). */
async function loadFixture(): Promise<QualificationProfile> {
  const raw = await readFile(FIXTURE_PATH, "utf8");
  return validateQualificationProfile(JSON.parse(raw));
}

/**
 * Honest minimal profile for novel equipment when no LLM is available: just the base
 * identification fields, blank, so the SME grid renders something correct (never the
 * tablet-press defaults). In production Nebius is present, so the live path runs.
 */
function genericProfile(equipmentType: string): QualificationProfile {
  return {
    equipment_type: equipmentType || "equipment",
    spec_fields: EQUIPMENT_SPEC_FIELDS.filter((f) => f.group === "identification"),
    gap_questions: [],
    iq_items: [],
    oq_items: [],
    pq_items: [],
  };
}

/**
 * Infer the qualification profile for the given equipment. Live attempt under a hard
 * wall-clock budget. On no key / timeout / error we fall back ONLY for the seeded
 * Sejong demo (its committed fixture); any other equipment gets a minimal generic
 * profile — never a Sejong placeholder. We no longer write the fixture (that
 * cross-contaminated the Sejong seed with whatever ran last).
 */
export async function generateProfile(
  input: ProfileInput,
): Promise<ProfileResult> {
  const sejong = isSejongEquipment(input.equipmentLabel, input.equipmentType);
  const fallback = async (): Promise<ProfileResult> =>
    sejong
      ? { profile: await loadFixture(), source: "fixture" }
      : { profile: genericProfile(input.equipmentType ?? input.equipmentLabel), source: "fixture" };

  if (!hasNebiusEnv()) return fallback();

  try {
    const raw = await nebiusToolCall({
      model: NEBIUS_MODEL_DRAFT,
      system: SYSTEM,
      user: userMessage(input),
      toolName: "emit_profile",
      parameters: QUALIFICATION_PROFILE_JSON_SCHEMA as Record<string, unknown>,
      timeoutMs: LIVE_BUDGET_MS,
    });
    return { profile: validateQualificationProfile(raw), source: "live" };
  } catch {
    // aborted / network / no-tool-call / parse error
    return fallback();
  }
}
