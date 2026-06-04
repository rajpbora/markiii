import { NextResponse } from "next/server";
import { getSpec, lockSpec, appendAudit } from "@/lib/db/queries";
import {
  validateEquipmentSpec,
  deriveFieldStatus,
  type SpecFieldStatusMap,
} from "@/lib/schemas/equipmentSpec";
import type { Signer } from "@/lib/workflow/stateMachine";

export const runtime = "nodejs";

/**
 * POST { runId, spec, fieldStatus, signer } — THE GATE.
 * Locks the (possibly edited) spec as the single source of truth. Nothing
 * downstream may generate until this succeeds. The signer + timestamp + the field
 * the SME marked unknown all land in the audit log.
 */
export async function POST(req: Request) {
  let runId = "";
  let rawSpec: unknown = null;
  let fieldStatus: SpecFieldStatusMap | undefined;
  let signer: Signer | null = null;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      spec?: unknown;
      fieldStatus?: unknown;
      signer?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    rawSpec = body.spec ?? null;
    fieldStatus = body.fieldStatus as SpecFieldStatusMap | undefined;
    const s = body.signer as { name?: unknown; role?: unknown } | undefined;
    if (s && typeof s.name === "string" && typeof s.role === "string") {
      signer = { name: s.name, role: s.role };
    }
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, spec, signer }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  if (!signer || !signer.name.trim()) {
    return NextResponse.json({ error: "A signer name + role is required to lock the spec" }, { status: 400 });
  }

  const existing = await getSpec(runId);
  if (!existing) {
    return NextResponse.json({ error: "No spec to lock for this run — run discovery first" }, { status: 409 });
  }
  if (existing.status === "locked") {
    return NextResponse.json({ ok: true, alreadyLocked: true });
  }

  // Normalize the edited spec; fall back to deriving status if the client omitted it.
  const payload = validateEquipmentSpec({ spec: rawSpec, source_refs: existing.source_refs });
  const status = fieldStatus ?? deriveFieldStatus(payload);

  await lockSpec(runId, payload.spec, status, signer);
  await appendAudit(runId, {
    actor: `${signer.name} — ${signer.role}`,
    action: "lock_spec",
    target: "EquipmentSpec",
    detail: {
      unknownFields: Object.entries(status)
        .filter(([, v]) => v === "unknown")
        .map(([k]) => k),
    },
  });

  return NextResponse.json({ ok: true });
}
