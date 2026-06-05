import { NextResponse } from "next/server";
import { getSpec, lockSpec, appendAudit } from "@/lib/db/queries";
import {
  validateEquipmentSpec,
  deriveFieldStatus,
  type SpecFieldStatusMap,
} from "@/lib/schemas/equipmentSpec";
import type { Signer } from "@/lib/workflow/stateMachine";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

/**
 * POST { runId, spec, fieldStatus } — THE GATE.
 * Locks the (possibly edited) spec as the single source of truth. The signer is
 * the authenticated user (we no longer trust a free-text signer). The signer +
 * timestamp + the fields the SME marked unknown all land in the audit log.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const signer: Signer = {
    userId: user.userId,
    name: user.fullName || user.email || "Unknown",
    role: user.role,
  };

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
