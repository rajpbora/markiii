import { NextResponse } from "next/server";
import JSZip from "jszip";
import {
  assertSpecLocked,
  getRun,
  getDocument,
  getDocuments,
  appendAudit,
  setBinderPath,
  setDocxPath,
  SpecNotLockedError,
} from "@/lib/db/queries";
import { buildDocx, docxFilename, binderFilename } from "@/lib/export/docx";
import { isGeneratedDocId } from "@/lib/schemas/document";
import { uploadObject, binderObjectPath } from "@/lib/storage/objects";
import { getCurrentUser } from "@/lib/auth/currentUser";

export const runtime = "nodejs";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * GET /api/export?runId=…&docId=…   → one document as a .docx attachment
 * GET /api/export?runId=…&all=1      → the whole binder as a .zip of .docx files
 *
 * Spec-lock is the first check (golden rule #2). The .docx rendering preserves gap
 * markers + citations verbatim; only generated documents are exported.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const runId = url.searchParams.get("runId") ?? "";
  const docIdParam = url.searchParams.get("docId");
  const all = url.searchParams.get("all") === "1";

  if (!runId) return NextResponse.json({ error: "Missing runId" }, { status: 400 });

  try {
    await assertSpecLocked(runId);
  } catch (e) {
    if (e instanceof SpecNotLockedError) {
      return NextResponse.json({ error: e.message }, { status: 409 });
    }
    throw e;
  }

  const run = await getRun(runId);
  const equipmentLabel = run?.equipment_label ?? "equipment";
  const user = await getCurrentUser();
  const actor = user ? `${user.fullName || user.email} — ${user.role}` : "system";

  // ── single document ──────────────────────────────────────────────────────────────
  if (!all) {
    if (!isGeneratedDocId(docIdParam)) {
      return NextResponse.json(
        { error: "docId must be one of urs, iq, oq, pq, rtm, vsr (or pass all=1)" },
        { status: 400 },
      );
    }
    const doc = await getDocument(runId, docIdParam);
    if (!doc) {
      return NextResponse.json(
        { error: `Cannot export "${docIdParam}": it has not been generated yet.` },
        { status: 409 },
      );
    }
    const buf = await buildDocx(doc, equipmentLabel);
    const filename = docxFilename(equipmentLabel, docIdParam);
    let storagePath: string | null = null;
    try {
      storagePath = await uploadObject("binders", binderObjectPath(runId, filename), buf, DOCX_MIME);
      await setDocxPath(runId, docIdParam, storagePath);
    } catch {
      // Storage write is best-effort; still return the download.
    }
    await appendAudit(runId, {
      actor,
      action: "export_document",
      target: docIdParam,
      detail: { filename, bytes: buf.length, storagePath, exportedAt: new Date().toISOString() },
    });
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": DOCX_MIME,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // ── full binder (zip) ──────────────────────────────────────────────────────────────
  const docs = await getDocuments(runId);
  if (docs.length === 0) {
    return NextResponse.json(
      { error: "No generated documents to export yet." },
      { status: 409 },
    );
  }
  const zip = new JSZip();
  for (const doc of docs) {
    const buf = await buildDocx(doc, equipmentLabel);
    zip.file(docxFilename(equipmentLabel, doc.docId), buf);
  }
  const zipBuf = await zip.generateAsync({ type: "nodebuffer" });
  const filename = binderFilename(equipmentLabel);
  let binderPath: string | null = null;
  try {
    binderPath = await uploadObject("binders", binderObjectPath(runId, filename), zipBuf, "application/zip");
    await setBinderPath(runId, binderPath);
  } catch {
    // best-effort
  }
  await appendAudit(runId, {
    actor,
    action: "export_binder",
    detail: { filename, count: docs.length, bytes: zipBuf.length, binderPath, exportedAt: new Date().toISOString() },
  });
  return new NextResponse(new Uint8Array(zipBuf), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
