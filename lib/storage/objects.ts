import { getServerClient } from "../db/supabase";

// Thin Supabase Storage helpers (secret-key client, server-only). Buckets are
// created in migration 0012: `brochures` (uploaded datasheets) and `binders`
// (exported .docx + .zip). Uploads are best-effort from the caller's perspective:
// export still streams the file to the browser even if the Storage write fails.

/** Upload bytes to a bucket/path (upsert). Returns the stored path. */
export async function uploadObject(
  bucket: "brochures" | "binders",
  path: string,
  bytes: Buffer | Uint8Array,
  contentType: string,
): Promise<string> {
  const db = getServerClient();
  const { error } = await db.storage
    .from(bucket)
    .upload(path, bytes, { upsert: true, contentType });
  if (error) throw new Error(`uploadObject(${bucket}/${path}): ${error.message}`);
  return path;
}

/** A time-stable-ish suffix derived from the run + doc (no Date.now in hot path). */
export function binderObjectPath(runId: string, filename: string): string {
  return `${runId}/${filename}`;
}
