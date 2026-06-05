import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";
import { Button } from "@/components/ui/button";

const COLS = ["URS", "IQ", "OQ", "PQ", "RTM", "VSR", "CSV"] as const;

const EQUIPMENT = [
  {
    name: "Tablet Press — GRC-15S",
    manufacturer: "Sejong Pharmatech",
    cells: ["y", "y", "y", "y", "y", "y", "y"] as const,
    run: "Open",
  },
  {
    name: "Capsule Filler — GKF 2500",
    manufacturer: "Bosch",
    cells: ["y", "y", "y", "c", "y", "y", "y"] as const,
    run: "Open",
  },
  {
    name: "Fluid-Bed Dryer — GPCG 30",
    manufacturer: "Glatt",
    cells: ["y", "y", "y", "c", "y", "y", "n"] as const,
    run: "Planned",
  },
  {
    name: "Blister Line — C80",
    manufacturer: "IMA",
    cells: ["y", "y", "y", "n", "y", "y", "y"] as const,
    run: "Planned",
  },
] as const;

function ScopeCell({ value }: { value: "y" | "c" | "n" }) {
  if (value === "y") {
    return (
      <span className="inline-flex text-signed-fg">
        <Check className="size-4" strokeWidth={2} aria-hidden />
      </span>
    );
  }
  if (value === "c") {
    return (
      <span className="mono-id rounded-[5px] bg-prog-bg px-1.5 py-0.5 text-[10px] text-prog-fg">
        if req
      </span>
    );
  }
  return (
    <span className="inline-flex text-line-strong">
      <Minus className="size-4" strokeWidth={2} aria-hidden />
    </span>
  );
}

export function V2ProjectPlan() {
  return (
    <V2AppShell>
      <div className="flex-1 overflow-auto px-10 py-7">
        <div className="mono-id text-ink-muted">Projects / Solid Dose Suite B</div>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="ui-title text-ink">Project plan — 2026 Requalification</h1>
            <p className="ui-body mt-2 max-w-xl text-ink-secondary">
              The master reference for the engagement. It defines scope and dictates every
              deliverable per equipment; each row below spawns a qualification run.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2.5">
            <div className="inline-flex overflow-hidden rounded-md border border-line-strong">
              <span className="bg-primary px-3 py-1.5 text-[12.5px] font-semibold text-white">
                In-house
              </span>
              <span className="px-3 py-1.5 text-[12.5px] font-semibold text-ink-secondary">
                Consulting
              </span>
            </div>
            <span className="mono-id rounded-sm bg-active-bg px-2.5 py-1 text-active-fg">
              Plan approved
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            ["Objective", "Requalify solid-dose suite after facility upgrade"],
            ["Standards", "GAMP 5 · ASTM E2500 · Annex 15 / 11 · 21 CFR 210/211/Part 11"],
            ["Equipment in scope", "4 systems · 1 consulting partner"],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-md border border-hairline bg-surface p-4 shadow-[var(--shadow-card)]"
            >
              <div className="ui-micro text-ink-muted">{title}</div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 overflow-hidden rounded-md border border-hairline bg-surface shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
            <span className="text-[15px] font-semibold text-ink">Equipment &amp; deliverable scope</span>
            <span className="mono-id text-ink-muted">rulebook-driven · Core 6 + CSV column</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-hairline bg-bg-app">
                  <th className="px-5 py-2.5 font-medium text-ink-secondary">Equipment</th>
                  {COLS.map((c) => (
                    <th key={c} className="px-2 py-2.5 text-center font-mono text-[11px] font-medium text-ink-muted">
                      {c}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-center font-medium text-ink-secondary">Run</th>
                </tr>
              </thead>
              <tbody>
                {EQUIPMENT.map((row) => (
                  <tr key={row.name} className="border-b border-hairline last:border-0">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-ink">{row.name}</div>
                      <div className="mono-id text-[11px] text-ink-muted">{row.manufacturer}</div>
                    </td>
                    {row.cells.map((c, i) => (
                      <td key={i} className="px-2 py-3 text-center">
                        <ScopeCell value={c} />
                      </td>
                    ))}
                    <td className="px-3 py-3 text-center">
                      <span className="mono-id rounded-sm bg-active-bg px-2 py-0.5 text-[11px] text-active-fg">
                        {row.run}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-ink-secondary">
            <span className="mono-id text-prog-fg">if req</span> = PQ included only for
            process-critical equipment · <span className="mono-id">CSV</span> = computerised-system
            track
          </p>
          <Button variant="primary" asChild>
            <Link href="/v2/dashboard">
              Open qualification runs
              <ArrowRight className="size-4" strokeWidth={1.9} aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </V2AppShell>
  );
}
