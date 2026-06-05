import { NextResponse } from "next/server";
import {
  getRun,
  getSpec,
  getQualificationProfile,
  upsertQualificationProfile,
  appendAudit,
} from "@/lib/db/queries";
import { generateProfile } from "@/lib/agents/profiler";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

// POST { runId, force? } — generate the per-equipment QualificationProfile (the
// LLM-driven generalization step). Runs after spec extraction; its spec_fields /
// gap_questions / IQ-OQ-PQ items drive the SME grid, gap form, and drafter prompts.
// GOLDEN RULE: the rulebook still decides WHICH docs + ORDER — this only supplies
// field/question/test-item CONTENT. Idempotent unless force=true.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  let runId = "";
  let force = false;
  try {
    const body = (await req.json()) as { runId?: unknown; force?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    force = body.force === true;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId }" }, { status: 400 });
  }
  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  if (!force) {
    const existing = await getQualificationProfile(runId);
    if (existing) {
      return NextResponse.json({ ok: true, profile: existing, cached: true });
    }
  }

  const run = await getRun(runId);
  // The profile is generated UP FRONT (before discovery) so its spec_fields shape the
  // discovery extraction + the SME grid. The spec is optional — pass it if discovery
  // already ran, to enrich the profile.
  const spec = await getSpec(runId);

  const equipmentLabel = run?.equipment_label || "equipment";
  const equipmentType = run?.routing?.extractedEquipment?.equipmentType ?? undefined;
  const { profile, source } = await generateProfile({
    equipmentLabel,
    equipmentType,
    spec: spec?.spec,
    intakeText: run?.intake_text ?? undefined,
  });

  await upsertQualificationProfile(runId, profile, profile.equipment_type, source, "agent");
  await appendAudit(runId, {
    actor: "agent",
    action: "generate_profile",
    target: "QualificationProfile",
    detail: {
      source,
      equipment_type: profile.equipment_type,
      spec_fields: profile.spec_fields.length,
      gap_questions: profile.gap_questions.length,
      iq_items: profile.iq_items.length,
      oq_items: profile.oq_items.length,
      pq_items: profile.pq_items.length,
    },
  });

  return NextResponse.json({ ok: true, profile, source, cached: false });
}
