"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { V2Avatar } from "@/components/v2/shell/V2Avatar";
import { V2ProgressSegments } from "@/components/v2/shell/V2ProgressSegments";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { V2WorkflowRow } from "@/lib/v2/types";
import { manufacturerModelLabel } from "@/lib/v2/adapters/mappers";
import { V2StatusBadge } from "./V2StatusBadge";

const FILTERS = [
  "All",
  "Needs action",
  "Awaiting signature",
  "In execution",
  "Complete",
] as const;
type Filter = (typeof FILTERS)[number];

function matchesFilter(row: V2WorkflowRow, filter: Filter): boolean {
  if (filter === "All") return true;
  if (filter === "Complete") return row.currentStatus === "signed";
  if (filter === "Awaiting signature") return row.currentStatus === "awaiting";
  if (filter === "In execution") {
    return row.currentStep.toLowerCase().includes("execution");
  }
  if (filter === "Needs action") {
    return (
      row.currentStatus === "awaiting" ||
      row.currentStatus === "active" ||
      row.currentStatus === "inprogress"
    );
  }
  return true;
}

export function V2Workflows({ rows: initialRows }: { rows: V2WorkflowRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialRows.filter((row) => {
      if (!matchesFilter(row, filter)) return false;
      if (!q) return true;
      return (
        row.equipment.toLowerCase().includes(q) ||
        row.manufacturer.toLowerCase().includes(q) ||
        row.model.toLowerCase().includes(q) ||
        row.currentStep.toLowerCase().includes(q) ||
        row.ownerName.toLowerCase().includes(q)
      );
    });
  }, [initialRows, query, filter]);

  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-[30px]">
        <div className="max-w-5xl">
          <h1 className="ui-title text-ink">Ongoing workflows</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-secondary">
            Cross-equipment view of every active qualification run — current step,
            progress, and owner at a glance.
          </p>
        </div>

        <div className="mb-5 mt-[22px] flex flex-wrap items-center gap-2">
          <div className="relative w-full max-w-[280px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.6}
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search runs…"
              className="h-[38px] pl-9"
              aria-label="Search workflows"
            />
          </div>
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
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-hairline bg-bg-app">
                <th className="ui-micro px-4 py-3 text-ink-muted">Equipment</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Manufacturer · Model</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Current step</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Progress</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Owner</th>
                <th className="ui-micro px-4 py-3 text-ink-muted">Updated</th>
                <th className="ui-micro px-4 py-3 text-right text-ink-muted">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center ui-body text-ink-secondary">
                    No workflows match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.runId}
                    className="border-b border-hairline last:border-b-0 transition-colors hover:bg-bg-app/60"
                  >
                    <td className="px-4 py-3.5">
                      <span className="text-[14px] font-semibold text-ink">{row.equipment}</span>
                    </td>
                    <td className="mono-id px-4 py-3.5 text-ink-secondary">
                      {manufacturerModelLabel(row.manufacturer, row.model)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[13px] text-ink">{row.currentStep}</span>
                        <V2StatusBadge
                          status={row.currentStatus}
                          label={
                            row.currentStatus === "signed"
                              ? "Complete"
                              : row.currentStatus === "awaiting"
                                ? "Awaiting signature"
                                : row.currentStatus === "inprogress"
                                  ? "In progress"
                                  : row.currentStatus === "active"
                                    ? "Active"
                                    : "New"
                          }
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1.5">
                        <V2ProgressSegments signed={row.signed} total={row.totalSteps} />
                        <span className="mono-id text-[11px] text-ink-muted">
                          {row.signed} of {row.totalSteps} signed
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <V2Avatar initials={row.ownerInitials} size={24} />
                        <span className="text-[13px] text-ink-secondary">{row.ownerName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-0.5">
                        <span className="mono-id text-ink-muted">{row.updated}</span>
                        <span className="mono-id text-[10.5px] text-ink-muted/70">
                          Started {row.started}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/workspace?run=${encodeURIComponent(row.runId)}`}
                        className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                      >
                        Open
                        <ArrowRight className="size-3.5" strokeWidth={1.9} aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </V2AppShell>
  );
}
