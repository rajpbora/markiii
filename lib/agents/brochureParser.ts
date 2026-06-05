import pdfParse from "pdf-parse";

// Parse an uploaded brochure/manual into plain text so the discoverer can extract
// the EquipmentSpec from it (offline / no web_search). Supports PDF (via pdf-parse,
// a CommonJS module imported as a default export) and Markdown/plain text.

export interface BrochureFile {
  name: string;
  bytes: Buffer | Uint8Array;
  mime?: string;
}

/** Decode an uploaded brochure file into UTF-8 text. */
export async function parseBrochure(file: BrochureFile): Promise<{ text: string }> {
  const name = (file.name ?? "").toLowerCase();
  const mime = (file.mime ?? "").toLowerCase();
  const buf = Buffer.from(file.bytes);

  if (name.endsWith(".pdf") || mime === "application/pdf") {
    const data = await pdfParse(buf);
    return { text: data.text };
  }

  if (
    name.endsWith(".md") ||
    name.endsWith(".markdown") ||
    name.endsWith(".txt") ||
    mime.startsWith("text/")
  ) {
    return { text: buf.toString("utf8") };
  }

  throw new Error(
    `unsupported file type: ${file.name || "(unnamed)"}${mime ? ` (${mime})` : ""}`,
  );
}
