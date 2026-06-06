import { NextResponse } from "next/server";
import {
  getSpec,
  patchDraftSpec,
  appendAudit,
  getQualificationProfile,
  SpecNotFoundError,
  SpecAlreadyLockedError,
} from "@/lib/db/queries";
import {
  validateEquipmentSpec,
  deriveFieldStatus,
  EQUIPMENT_SPEC_FIELDS,
  type SpecFieldStatusMap,
} from "@/lib/schemas/equipmentSpec";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

/**
 * POST { runId, spec, fieldStatus? } — persist in-progress SME edits on the verify
 * step without locking. Preserves discovery metadata on the equipment_specs row.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let runId = "";
  let rawSpec: unknown = null;
  let fieldStatus: SpecFieldStatusMap | undefined;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      spec?: unknown;
      fieldStatus?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    rawSpec = body.spec ?? null;
    fieldStatus = body.fieldStatus as SpecFieldStatusMap | undefined;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, spec }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  const existing = await getSpec(runId);
  if (!existing) {
    return NextResponse.json(
      { error: "No spec to save for this run — run discovery first" },
      { status: 409 },
    );
  }
  if (existing.status === "locked") {
    return NextResponse.json({ ok: true, alreadyLocked: true });
  }

  // Validate against the run's per-equipment profile fields — NOT the tablet-press
  // defaults — or non-default spec fields get whitelisted away and the draft is wiped.
  const profile = await getQualificationProfile(runId);
  const specFields = profile?.spec_fields?.length ? profile.spec_fields : EQUIPMENT_SPEC_FIELDS;
  const payload = validateEquipmentSpec(
    { spec: rawSpec, source_refs: existing.source_refs },
    specFields,
  );
  const status = fieldStatus ?? deriveFieldStatus(payload, specFields);

  try {
    await patchDraftSpec(runId, { spec: payload.spec, field_status: status });
  } catch (e) {
    if (e instanceof SpecNotFoundError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    if (e instanceof SpecAlreadyLockedError) {
      return NextResponse.json({ ok: true, alreadyLocked: true });
    }
    throw e;
  }

  await appendAudit(runId, {
    actor: user.fullName || user.email || "Unknown",
    action: "save_spec_draft",
    target: "EquipmentSpec",
    detail: {
      unknownFields: Object.entries(status)
        .filter(([, v]) => v === "unknown")
        .map(([k]) => k),
    },
  });

  return NextResponse.json({ ok: true });
}
