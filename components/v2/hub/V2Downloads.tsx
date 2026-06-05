"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, FileArchive, Search } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { V2CompletedBinder } from "@/lib/v2/types";
import { exportDocumentUrl, triggerDownload } from "@/lib/v2/adapters/api";

export function V2Downloads({ binders: initialBinders }: { binders: V2CompletedBinder[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busyRunId, setBusyRunId] = useState<string | null>(null);

  const binders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialBinders;
    return initialBinders.filter(
      (b) =>
        b.equipment.toLowerCase().includes(q) ||
        b.filename.toLowerCase().includes(q) ||
        b.exportedBy.toLowerCase().includes(q),
    );
  }, [initialBinders, query]);

  function onDownloadBinder(binder: V2CompletedBinder) {
    setBusyRunId(binder.runId);
    setStatus(null);
    try {
      triggerDownload(exportDocumentUrl({ runId: binder.runId, all: true }));
      setStatus(`Download started — ${binder.filename}`);
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusyRunId(null);
    }
  }

  function onDownloadDoc(binder: V2CompletedBinder, docId: string) {
    setBusyRunId(`${binder.runId}-${docId}`);
    setStatus(null);
    try {
      triggerDownload(exportDocumentUrl({ runId: binder.runId, docId }));
      setStatus(`Download started — ${docId.toUpperCase()}.docx`);
    } finally {
      setBusyRunId(null);
    }
  }

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <div className="max-w-5xl">
          <h1 className="ui-title text-ink">Completed binders</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-secondary">
            Download previously exported qualification binders (.zip) and individual signed
            documents (.docx). Exports mirror{" "}
            <span className="mono-id">GET /api/export</span>.
          </p>
        </div>

        <div className="mt-[22px] max-w-[280px]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.6}
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search equipment or filename…"
              className="h-[38px] pl-9"
              aria-label="Search completed binders"
            />
          </div>
        </div>

        {status && (
          <p role="status" className="ui-body mt-4 text-signed-fg">
            {status}
          </p>
        )}

        {binders.length === 0 ? (
          <div className="mt-10 rounded-md border border-hairline bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <FileArchive className="mx-auto size-10 text-ink-muted" strokeWidth={1.5} aria-hidden />
            <p className="ui-body mt-4 text-ink-secondary">No completed binders match your search.</p>
            <Link
              href="/v2/workflows"
              className="mt-3 inline-flex text-[14px] font-semibold text-primary hover:text-primary-hover"
            >
              View ongoing workflows →
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-md border border-hairline bg-surface shadow-[var(--shadow-card)]">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-bg-app">
                  <th className="ui-micro px-4 py-3 text-ink-muted">Equipment</th>
                  <th className="ui-micro px-4 py-3 text-ink-muted">Completed</th>
                  <th className="ui-micro px-4 py-3 text-ink-muted">Documents</th>
                  <th className="ui-micro px-4 py-3 text-ink-muted">Binder file</th>
                  <th className="ui-micro px-4 py-3 text-ink-muted">Exported by</th>
                  <th className="ui-micro px-4 py-3 text-right text-ink-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {binders.map((binder) => (
                  <tr
                    key={binder.runId}
                    className="border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-app/60"
                  >
                    <td className="px-4 py-3.5 text-[14px] font-semibold text-ink">
                      {binder.equipment}
                    </td>
                    <td className="mono-id px-4 py-3.5 text-ink-muted">{binder.completedAt}</td>
                    <td className="mono-id px-4 py-3.5 text-ink-secondary">
                      {binder.signedCount} of {binder.totalSteps} signed
                    </td>
                    <td className="mono-id max-w-[220px] truncate px-4 py-3.5 text-ink-muted">
                      {binder.filename}
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-ink-secondary">
                      {binder.exportedBy}
                      <span className="mono-id text-ink-muted"> · {binder.exportedRole}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={busyRunId === binder.runId}
                          onClick={() => onDownloadBinder(binder)}
                        >
                          <Download strokeWidth={1.9} aria-hidden />
                          {busyRunId === binder.runId ? "Downloading…" : "Download binder"}
                        </Button>
                        <details className="relative">
                          <summary className="cursor-pointer list-none rounded-sm border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-bg-app focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                            Individual docs
                          </summary>
                          <div className="absolute right-0 z-10 mt-1 min-w-[140px] rounded-md border border-hairline bg-surface py-1 shadow-[var(--shadow-card)]">
                            {(["urs", "iq", "oq", "pq", "rtm", "vsr"] as const).map((docId) => (
                              <button
                                key={docId}
                                type="button"
                                disabled={busyRunId === `${binder.runId}-${docId}`}
                                onClick={() => onDownloadDoc(binder, docId)}
                                className="block w-full px-3 py-1.5 text-left text-[13px] font-medium text-ink-secondary hover:bg-bg-app hover:text-ink disabled:opacity-50"
                              >
                                {docId.toUpperCase()}.docx
                              </button>
                            ))}
                          </div>
                        </details>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </V2AppShell>
  );
}
