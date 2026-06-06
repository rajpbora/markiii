import { NextResponse } from "next/server";
import { discoverSpec } from "@/lib/agents/discoverer";
import { ensureProfile, discoveryContext } from "@/lib/agents/discoveryContext";
import { getRun, upsertDraftSpec, appendAudit } from "@/lib/db/queries";
import { deriveFieldStatus } from "@/lib/schemas/equipmentSpec";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST { runId, model, uploadedText? } — re-extract once a disambiguation answer pins the
 * model. Pins the resolved model so the discoverer no longer asks, and (when the source was
 * an uploaded brochure) re-reads THAT brochure's chosen column instead of falling back to web
 * search. Overwrites the draft.
 */
export async function POST(req: Request) {
  let runId = "";
  let model = "";
  let uploadedText: string | undefined;
  try {
    const body = (await req.json()) as {
      runId?: unknown;
      model?: unknown;
      uploadedText?: unknown;
    };
    runId = typeof body.runId === "string" ? body.runId : "";
    model = typeof body.model === "string" ? body.model : "";
    uploadedText =
      typeof body.uploadedText === "string" && body.uploadedText.trim()
        ? body.uploadedText
        : undefined;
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

  // The disambiguation answer pins the model — re-extract that exact model directly
  // (no further disambiguation), using the per-equipment profile fields.
  const profile = await ensureProfile(run);
  const ctx = discoveryContext(run, profile);
  const result = await discoverSpec({
    ...ctx,
    model,
    uploadedText,
    freeText: run.intake_text ?? undefined,
  });
  const resolved = { ...result, disambiguation: null };
  const field_status = deriveFieldStatus(resolved, ctx.specFields);
  await upsertDraftSpec(runId, { ...resolved, field_status });
  await appendAudit(runId, {
    actor: "agent:discoverer",
    action: "extract_spec",
    target: model,
    detail: { source: result.source, equipmentType: ctx.equipmentType },
  });

  return NextResponse.json({
    spec: resolved.spec,
    source_refs: resolved.source_refs,
    disambiguation: null,
    brochure_url: resolved.brochure_url,
    field_status,
    spec_fields: ctx.specFields,
    status: "draft",
    source: result.source,
  });
}
