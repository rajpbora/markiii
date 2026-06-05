"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import type { V2QueueRow } from "@/lib/v2/types";
import { cn } from "@/lib/utils";
import { V2QueueStatusBadge } from "./V2QueueStatusBadge";

const FILTERS = ["All", "Needs review", "Comments", "Awaiting signature"] as const;
type Filter = (typeof FILTERS)[number];

const KPI = [
  { key: "review" as const, label: "Needs review", fg: "text-active-fg", bg: "bg-active-bg" },
  { key: "comments" as const, label: "Comments to resolve", fg: "text-prog-fg", bg: "bg-prog-bg" },
  { key: "sign" as const, label: "Awaiting your signature", fg: "text-await-fg", bg: "bg-await-bg" },
];

function matchesFilter(row: V2QueueRow, filter: Filter): boolean {
  if (filter === "All") return true;
  if (filter === "Needs review") return row.statusKind === "review";
  if (filter === "Comments") return row.statusKind === "comments";
  return row.statusKind === "sign";
}

export function V2ReviewQueue({ rows: queueRows }: { rows: V2QueueRow[] }) {
  const [filter, setFilter] = useState<Filter>("All");

  const counts = useMemo(() => {
    return {
      review: queueRows.filter((r) => r.statusKind === "review").length,
      comments: queueRows.filter((r) => r.statusKind === "comments").length,
      sign: queueRows.filter((r) => r.statusKind === "sign").length,
    };
  }, [queueRows]);

  const rows = useMemo(
    () => queueRows.filter((r) => matchesFilter(r, filter)),
    [queueRows, filter],
  );

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-7">
        <div className="max-w-5xl">
          <h1 className="ui-title text-ink">Review &amp; routing queue</h1>
          <p className="mt-1.5 max-w-[620px] text-[13.5px] text-ink-secondary">
            Every document across all equipment that needs your review, comment resolution, or
            signature — the manager&apos;s parallel document queue.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {KPI.map((k) => (
            <div
              key={k.key}
              className="flex items-center gap-3 rounded-md border border-hairline bg-surface px-4 py-3.5 shadow-[var(--shadow-card)]"
            >
              <span className={cn("text-[26px] font-bold tabular-nums", k.fg)}>
                {counts[k.key]}
              </span>
              <span className="text-[13px] text-ink-secondary">{k.label}</span>
            </div>
          ))}
        </div>

        <div className="mb-3.5 mt-4 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-sm px-3 py-1.5 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                filter === f
                  ? "bg-primary-tint text-primary"
                  : "border border-hairline bg-surface text-ink-secondary hover:bg-bg-app",
              )}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-md border border-hairline bg-surface shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-bg-app">
                <th className="ui-micro px-4 py-3 pl-[18px] text-ink-muted">Document</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Stage</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Status</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Comments</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Submitted by</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Age</th>
                <th className="ui-micro px-4 py-3 text-right text-ink-muted">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-app/60"
                >
                  <td className="px-4 py-3 pl-[18px] text-[13px] font-semibold text-ink">
                    {row.equipmentLabel}
                  </td>
                  <td className="mono-id px-4 py-3 text-primary">{row.stage}</td>
                  <td className="px-4 py-3">
                    <V2QueueStatusBadge kind={row.statusKind} label={row.statusLabel} />
                  </td>
                  <td className="px-4 py-3">
                    {row.openComments > 0 ? (
                      <span className="mono-id rounded-[5px] bg-prog-bg px-[7px] py-0.5 text-[11px] text-prog-fg">
                        {row.openComments} open
                      </span>
                    ) : (
                      <span className="text-line-strong">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-ink-secondary">{row.submittedBy}</td>
                  <td className="mono-id px-4 py-3 text-[11.5px] text-ink-muted">{row.age}</td>
                  <td className="px-4 py-3 pr-3.5 text-right">
                    <Link
                      href={`/v2/workspace?run=${encodeURIComponent(row.runId)}&doc=${row.docId}`}
                      className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Open
                      <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </V2AppShell>
  );
}
