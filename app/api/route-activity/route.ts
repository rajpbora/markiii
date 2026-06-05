import { NextResponse } from "next/server";
import { routeActivity } from "@/lib/agents/router";
import { buildDag } from "@/lib/workflow/dag";
import { deriveInitialState } from "@/lib/workflow/stateMachine";
import { createRun, appendAudit, setRunEquipment } from "@/lib/db/queries";
import { getCurrentUser } from "@/lib/auth/currentUser";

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
    equipmentLabel,
    routing,
    workflowState: initialState,
  });
  // Link this run to its parent equipment (the multi-equipment model) + owner.
  if (equipmentId) {
    await setRunEquipment(runId, equipmentId, user?.userId).catch(() => {});
  }
  await appendAudit(runId, {
    actor: "system",
    action: "route_activity",
    target: routing.activityKey ?? undefined,
    detail: { matchedTriggers: routing.matchedTriggers },
  });

  return NextResponse.json({
    matched: true,
    runId,
    routing,
    order: routing.documents.map((d) => d.id),
    initialState,
  });
}
