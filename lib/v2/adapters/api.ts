import type { V2OrgUser } from "../types";

export type ExportBinderParams = { runId: string; all?: boolean; docId?: string };

/** Mirrors GET /api/users. */
export async function fetchOrgUsers(): Promise<V2OrgUser[]> {
  const res = await fetch("/api/users");
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to load team");
  return (data.users ?? []) as V2OrgUser[];
}

/** Mirrors GET /api/me. */
export async function fetchCurrentUser(): Promise<V2OrgUser | null> {
  const res = await fetch("/api/me");
  if (res.status === 401) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to load profile");
  const u = data.user as { id: string; full_name: string; role: string; email?: string };
  return {
    id: u.id,
    full_name: u.full_name,
    role: u.role,
    email: u.email,
  };
}

/** Stream export from GET /api/export. */
export function exportDocumentUrl(params: ExportBinderParams): string {
  const q = new URLSearchParams({ runId: params.runId });
  if (params.all) q.set("all", "1");
  if (params.docId) q.set("docId", params.docId);
  return `/api/export?${q.toString()}`;
}

export function triggerDownload(href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}
