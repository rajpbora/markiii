import {
  getQualificationProfile,
  upsertQualificationProfile,
  type RunRow,
} from "../db/queries";
import { generateProfile } from "./profiler";
import { isSejongEquipment } from "./sejongDemo";
import { EQUIPMENT_SPEC_FIELDS, type SpecFieldMeta } from "../schemas/equipmentSpec";
import type { QualificationProfile } from "../schemas/qualificationProfile";

// Shared by the discovery routes: ensure the per-equipment profile exists (generated
// UP FRONT from the equipment label/type so its spec_fields shape discovery), and build
// the equipment context the discoverer needs for a targeted, dynamic, Sejong-free run.

/** Ensure a QualificationProfile exists for the run (idempotent), returning it. */
export async function ensureProfile(run: RunRow): Promise<QualificationProfile> {
  const existing = await getQualificationProfile(run.id);
  if (existing) return existing;
  const equipmentType = run.routing?.extractedEquipment?.equipmentType ?? undefined;
  const { profile, source } = await generateProfile({
    equipmentLabel: run.equipment_label ?? "equipment",
    equipmentType,
    intakeText: run.intake_text ?? undefined,
  });
  await upsertQualificationProfile(
    run.id,
    profile,
    profile.equipment_type,
    source,
    "agent",
  ).catch(() => {});
  return profile;
}

export interface DiscoveryContext {
  label?: string;
  manufacturer?: string;
  model?: string;
  equipmentType?: string;
  specFields: SpecFieldMeta[];
  allowSejongFixture: boolean;
}

/** Equipment context for discoverSpec(), pulled from the run's routing + profile. */
export function discoveryContext(
  run: RunRow,
  profile: QualificationProfile,
): DiscoveryContext {
  const ex = run.routing?.extractedEquipment ?? null;
  const label = run.equipment_label ?? ex?.label ?? undefined;
  const equipmentType = ex?.equipmentType ?? profile.equipment_type;
  return {
    label,
    manufacturer: ex?.manufacturer,
    model: ex?.model,
    equipmentType,
    specFields: profile.spec_fields?.length ? profile.spec_fields : EQUIPMENT_SPEC_FIELDS,
    allowSejongFixture: isSejongEquipment(label, equipmentType),
  };
}
