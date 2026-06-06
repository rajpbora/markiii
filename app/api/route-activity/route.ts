import { NextResponse } from "next/server";
import { routeActivity, type RequiredDoc } from "@/lib/agents/router";
import { buildDag } from "@/lib/workflow/dag";
import { deriveInitialState } from "@/lib/workflow/stateMachine";
import {
  createRun,
  appendAudit,
  createEquipment,
  setRunEquipment,
  getDefaultOrgId,
  getEquipmentRequirements,
  upsertEquipmentRequirements,
} from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/currentUser";
import { hasNebiusEnv } from "@/lib/clients/nebius";
import { planRequiredDocuments, comingSoonDocs } from "@/lib/agents/requirementsPlanner";

// Node runtime (the router reads data/rulebook.json from disk; fs needs Node).
export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  let text = "";
  let equipmentId: string | null = null;
  let equipmentLabel: string | null = null;
  try {
    const body = (await req.json()) as { text?: unknown; equipmentId?: unknown; equipmentLabel?: unknown };
    text = typeof body.text === "string" ? body.text : "";
    equipmentId = typeof body.equipmentId === "string" ? body.equipmentId : null;
    equipmentLabel = typeof body.equipmentLabel === "string" ? body.equipmentLabel : null;
  } catch {
    return NextResponse.json(
      { error: "Expected a JSON body { text }" },
      { status: 400 },
    );
  }
  if (!text.trim()) {
    return NextResponse.json({ error: "Empty intake text" }, { status: 400 });
  }

  const routing = await routeActivity(text);
  if (!routing.matched) {
    return NextResponse.json({ matched: false, routing });
  }

  // The label this run is about — the client's value wins, else the AI-extracted one.
  const effectiveLabel =
    equipmentLabel ?? routing.extractedEquipment?.label ?? null;

  // Resolve the FULL required-document picture (Supabase-first → AI planner → rulebook
  // deferred). We draft only the Core-6; the rest are surfaced as "Required · Coming
  // soon" and skipped. Equipment knowledge is cached in Supabase, never in the repo.
  const deferredFallback: RequiredDoc[] = routing.documents
    .filter((d) => d.isDeferred)
    .map((d) => ({
      code: d.id,
      name: d.name,
      draftable: false,
      rationale: "Modeled in the rulebook dependency graph; drafting deferred.",
    }));

  const equipmentType =
    routing.extractedEquipment?.equipmentType ??
    (effectiveLabel ? effectiveLabel.toLowerCase() : null);

  let additionalRequired: RequiredDoc[] = [];
  let requirementsSource: "cache" | "ai" | "fallback" = "fallback";
  if (equipmentType) {
    try {
      const orgId = await getDefaultOrgId();
      const cached = await getEquipmentRequirements(orgId, equipmentType);
      if (cached && cached.requiredDocuments.length > 0) {
        additionalRequired = comingSoonDocs(cached.requiredDocuments);
        requirementsSource = "cache";
      } else if (hasNebiusEnv()) {
        const planned = await planRequiredDocuments(
          equipmentType,
          effectiveLabel ?? equipmentType,
          text,
        );
        await upsertEquipmentRequirements({
          orgId,
          equipmentType,
          displayLabel: effectiveLabel,
          requiredDocuments: planned,
          standards: routing.standards,
          source: "ai",
          createdBy: user?.userId ?? null,
        }).catch(() => {});
        additionalRequired = comingSoonDocs(planned);
        requirementsSource = "ai";
      }
    } catch {
      // Fall through to the rulebook deferred set.
    }
  }
  if (additionalRequired.length === 0) {
    additionalRequired = deferredFallback;
    requirementsSource = "fallback";
  }
  routing.additionalRequired = additionalRequired;

  // Derive the DAG + initial workflow state from the matched doc set so the
  // client renders a server-computed source of truth (URS Active, rest Locked,
  // DQ/CSV deferred).
  const dag = buildDag(
    routing.documents.map((d) => ({
      id: d.id,
      name: d.name,
      template: d.template,
      depends_on: d.dependsOn,
      mvp: d.isMvp,
      derived: d.isDerived,
      terminal: d.isTerminal,
    })),
  );
  const initialState = deriveInitialState(dag);

  // Persist the run as the source of truth across wizard steps; /verify rehydrates
  // the WorkflowRail from routing + workflow_state by run id.
  const runId = await createRun({
    activityKey: routing.activityKey ?? "unknown",
    intakeText: text,
    equipmentLabel: effectiveLabel,
    routing,
    workflowState: initialState,
  });
  // Link this run to its parent equipment (the multi-equipment model) + owner. When
  // the intake came straight from "New equipment" (no equipmentId), create the parent
  // equipment row now so the run shows up on the dashboard (which lists `equipment`).
  let parentEquipmentId = equipmentId;
  if (!parentEquipmentId && user) {
    const equipmentName =
      effectiveLabel ?? routing.extractedEquipment?.label ?? text.trim().slice(0, 80);
    try {
      const created = await createEquipment({
        createdBy: user.userId,
        label: equipmentName,
        equipmentType: equipmentType ?? undefined,
      });
      parentEquipmentId = created.id;
    } catch {
      // Non-fatal: the run is still created; it just won't have a parent equipment row.
    }
  }
  if (parentEquipmentId) {
    await setRunEquipment(runId, parentEquipmentId, user?.userId).catch(() => {});
  }
  await appendAudit(runId, {
    actor: "system",
    action: "route_activity",
    target: routing.activityKey ?? undefined,
    detail: {
      matchMethod: routing.matchMethod,
      matchedTriggers: routing.matchedTriggers,
      equipment: routing.extractedEquipment ?? effectiveLabel,
      requirementsSource,
      additionalRequiredCount: additionalRequired.length,
    },
  });

  return NextResponse.json({
    matched: true,
    runId,
    routing,
    order: routing.documents.map((d) => d.id),
    initialState,
  });
}
