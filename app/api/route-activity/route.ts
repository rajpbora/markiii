import { NextResponse } from "next/server";
import { routeActivity } from "@/lib/agents/router";
import { buildDag } from "@/lib/workflow/dag";
import { deriveInitialState } from "@/lib/workflow/stateMachine";

// Node runtime (the router reads data/rulebook.json from disk; fs needs Node).
export const runtime = "nodejs";

export async function POST(req: Request) {
  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown };
    text = typeof body.text === "string" ? body.text : "";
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

  return NextResponse.json({
    matched: true,
    routing,
    order: routing.documents.map((d) => d.id),
    initialState,
  });
}
