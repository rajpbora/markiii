import { NextResponse } from "next/server";
import { discoverSpec } from "@/lib/agents/discoverer";
import { ensureProfile, discoveryContext } from "@/lib/agents/discoveryContext";
import { getRun, getSpec, upsertDraftSpec, appendAudit } from "@/lib/db/queries";
import { deriveFieldStatus } from "@/lib/schemas/equipmentSpec";

// web_search + pdf parsing need the Node runtime (and the agent reads the fixture
// from disk on fallback).
export const runtime = "nodejs";
// Live web_search + extraction can run for a while; give it room.
// ensureProfile (~90s) + uploaded-text extraction (~55s) can exceed 120s on cold runs.
export const maxDuration = 300;

/**
 * POST { runId } — discover the datasheet and extract the EquipmentSpec, then
 * persist it as a DRAFT. If a draft already exists it is returned as-is (so the
 * verify page can mount without re-spending a discovery call on every refresh).
 */
export async function POST(req: Request) {
  let runId = "";
  let uploadedText: string | undefined;
  try {
    const body = (await req.json()) as { runId?: unknown; uploadedText?: unknown };
    runId = typeof body.runId === "string" ? body.runId : "";
    uploadedText =
      typeof body.uploadedText === "string" && body.uploadedText.trim()
        ? body.uploadedText
        : undefined;
  } catch {
    return NextResponse.json({ error: "Expected JSON body { runId }" }, { status: 400 });
  }
  if (!runId) {
    return NextResponse.json({ error: "Missing runId" }, { status: 400 });
  }

  const run = await getRun(runId);
  if (!run) {
    return NextResponse.json({ error: "Unknown run" }, { status: 404 });
  }

  // Idempotent: reuse an existing draft rather than re-running discovery.
  const existing = await getSpec(runId);
  if (existing && existing.status === "draft") {
    return NextResponse.json({ ...existing, source: "cached", reused: true });
  }
  if (existing && existing.status === "locked") {
    return NextResponse.json({ ...existing, source: "locked", reused: true });
  }

  // Ensure the per-equipment profile (its spec_fields shape the extraction + grid), then
  // run targeted, equipment-aware discovery. If the user gave an exact model at intake,
  // it's passed through for a direct search with no disambiguation.
  const profile = await ensureProfile(run);
  const ctx = discoveryContext(run, profile);
  const result = await discoverSpec({
    ...ctx,
    freeText: run.intake_text ?? undefined,
    uploadedText,
  });
  const field_status = result.field_status ?? deriveFieldStatus(result, ctx.specFields);
  await upsertDraftSpec(runId, { ...result, field_status });
  await appendAudit(runId, {
    actor: "agent:discoverer",
    action: "discover_brochure",
    target: result.brochure_url ?? undefined,
    detail: {
      source: result.source,
      equipmentType: ctx.equipmentType,
      fromUpload: Boolean(uploadedText),
      hasDisambiguation: Boolean(result.disambiguation),
    },
  });

  return NextResponse.json({
    spec: result.spec,
    source_refs: result.source_refs,
    disambiguation: result.disambiguation,
    brochure_url: result.brochure_url,
    field_status,
    spec_fields: ctx.specFields,
    status: "draft",
    source: result.source,
  });
}
