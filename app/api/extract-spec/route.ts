import { NextResponse } from "next/server";
import { discoverSpec } from "@/lib/agents/discoverer";
import { getRun, upsertDraftSpec, appendAudit } from "@/lib/db/queries";
import { deriveFieldStatus } from "@/lib/schemas/equipmentSpec";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST { runId, model } — re-extract once a disambiguation answer pins the model.
 * Pins the resolved model so the discoverer no longer asks, overwrites the draft.
 */
export async function POST(req: Request) {
  let runId = "";
  let model = "";
  try {
    const body = (await req.json()) as { runId?: unknown; model?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    model = typeof body.model === "string" ? body.model : "";
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId, model }" }, { status: 400 });
  }
  if (!runId || !model) {
    return NextResponse.json({ error: "Missing runId or model" }, { status: 400 });
  }

  const run = await getRun(runId);
  if (!run) {
    return NextResponse.json({ error: "Unknown run" }, { status: 404 });
  }

  const result = await discoverSpec({ freeText: run.intake_text ?? undefined, model });
  // The model is now resolved — clear any leftover disambiguation prompt.
  const resolved = { ...result, disambiguation: null };
  const field_status = deriveFieldStatus(resolved);
  await upsertDraftSpec(runId, { ...resolved, field_status });
  await appendAudit(runId, {
    actor: "agent:discoverer",
    action: "extract_spec",
    target: model,
    detail: { source: result.source },
  });

  return NextResponse.json({
    spec: resolved.spec,
    source_refs: resolved.source_refs,
    disambiguation: null,
    brochure_url: resolved.brochure_url,
    field_status,
    status: "draft",
    source: result.source,
  });
}
