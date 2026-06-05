import { NextResponse } from "next/server";
import { parseBrochure } from "@/lib/agents/brochureParser";
import { getServerClient } from "@/lib/db/supabase";

// pdf parsing + Supabase Storage upload need the Node runtime.
export const runtime = "nodejs";

/**
 * POST multipart/form-data { runId, file } — upload a brochure/manual to Supabase
 * Storage, parse it to text, and return that text so the caller can pass it to
 * /api/discover-brochure as `uploadedText` (skipping web_search). The storage path
 * is recorded on the run's equipment_specs row when one already exists.
 */
export async function POST(req: Request) {
  let runId = "";
  let file: File | null = null;
  try {
    const form = await req.formData();
    runId = String(form.get("runId") ?? "");
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Expected multipart/form-data with { runId, file }" },
      { status: 400 },
    );
  }

  if (!runId) {
    return NextResponse.json({ ok: false, error: "Missing runId" }, { status: 400 });
  }
  if (!file) {
    return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const path = `${runId}/${file.name}`;

  try {
    const supabase = getServerClient();

    const { error: uploadError } = await supabase.storage
      .from("brochures")
      .upload(path, bytes, { upsert: true, contentType: file.type || undefined });
    if (uploadError) {
      return NextResponse.json(
        { ok: false, error: `Storage upload failed: ${uploadError.message}` },
        { status: 500 },
      );
    }

    const { text } = await parseBrochure({
      name: file.name,
      bytes,
      mime: file.type,
    });

    // Record the storage path on the run's spec row if one exists yet (ignore otherwise).
    await supabase
      .from("equipment_specs")
      .update({ uploaded_brochure_path: path })
      .eq("run_id", runId);

    return NextResponse.json({ ok: true, path, text });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
