"use client";

import { useMemo, useState } from "react";
import {
  Beaker,
  Camera,
  Check,
  CircleX,
  Link2,
  Minus,
  PenLine,
} from "lucide-react";
import { V2TopBar } from "@/components/v2/shell/V2TopBar";
import { V2UserMenu } from "@/components/v2/shell/V2UserMenu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  V2_EXEC_SEED,
  V2_EXEC_STEPS,
  type V2ExecRecord,
} from "@/lib/v2/execution-mock";

const DEV_CLASSES = ["Minor", "Major", "Critical"] as const;

export function V2FieldExecution() {
  const [rec, setRec] = useState<Record<string, V2ExecRecord>>(V2_EXEC_SEED);

  function set(id: string, patch: Partial<V2ExecRecord>) {
    setRec((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), ...patch } }));
  }

  function mark(id: string, r: "pass" | "fail") {
    set(id, {
      r,
      ...(r === "fail" && !rec[id]?.dev ? { dev: "", cls: "Minor" } : {}),
    });
  }

  const total = V2_EXEC_STEPS.length;
  const done = V2_EXEC_STEPS.filter((s) => rec[s.id]?.r).length;
  const pass = V2_EXEC_STEPS.filter((s) => rec[s.id]?.r === "pass").length;
  const fail = V2_EXEC_STEPS.filter((s) => rec[s.id]?.r === "fail").length;
  const devs = V2_EXEC_STEPS.filter((s) => rec[s.id]?.r === "fail");
  const pct = Math.round((done / total) * 100);

  const ring = useMemo(() => {
    const C = 2 * Math.PI * 42;
    return { C, offset: C * (1 - done / total) };
  }, [done, total]);

  return (
    <div className="flex min-h-screen flex-col bg-bg-app">
      <V2TopBar
        equipmentContext={
          <>
            Field execution <span className="font-semibold text-ink">· Sejong GRC-15S</span>
          </>
        }
        right={<V2UserMenu />}
      />

      <div className="flex shrink-0 items-center gap-4 border-b border-hairline bg-surface px-7 py-3.5">
        <Beaker className="size-5 text-primary" strokeWidth={1.6} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="mono-id text-ink-muted">QF-IOQ-001 · Rev 1.0</span>
            <span className="mono-id inline-flex items-center gap-1.5 rounded-sm bg-active-bg px-2 py-0.5 text-[11px] font-semibold text-active-fg">
              <Minus className="size-3" strokeWidth={2} aria-hidden />
              In execution
            </span>
          </div>
          <h1 className="font-serif text-[18px] font-semibold text-ink">
            Installation &amp; Operational Qualification — execution
          </h1>
        </div>
        <span className="mono-id hidden items-center gap-1.5 rounded-md bg-signed-bg px-2.5 py-1 text-signed-fg sm:inline-flex">
          <Check className="size-3.5" strokeWidth={2} aria-hidden />
          Pre-approved 2026-06-03 · RB, ST
        </span>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 overflow-auto bg-surface">
          <table className="w-full min-w-[720px] border-collapse text-left text-[12.5px]">
            <thead>
              <tr className="sticky top-0 z-[1] border-b border-line-strong bg-paper">
                <th className="w-[140px] px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-secondary">
                  Step / Trace
                </th>
                <th className="w-[230px] px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-secondary">
                  Acceptance criteria
                </th>
                <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-secondary">
                  Actual result{" "}
                  <span className="font-normal normal-case text-ink-muted">(recorded in field)</span>
                </th>
                <th className="w-32 px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wide text-ink-secondary">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {V2_EXEC_STEPS.map((s, idx) => {
                const r = rec[s.id] ?? {};
                const rowCls =
                  r.r === "pass" ? "bg-signed-bg/40" : r.r === "fail" ? "bg-return-bg/40" : "";
                return (
                  <tr key={s.id} className={cn("border-b border-hairline align-top", rowCls)}>
                    <td className="px-3 py-3">
                      <div className="mono-id text-[11.5px] font-medium text-primary">{s.id}</div>
                      <div className="mt-1 text-[12.5px] font-semibold text-ink">{s.step}</div>
                      <div className="mono-id mt-1.5 inline-flex items-center gap-1 text-[10px] text-ink-muted">
                        <Link2 className="size-2.5" strokeWidth={1.6} aria-hidden />
                        {s.trace}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-medium text-ink">{s.acc}</span>
                      <div className="mt-1.5 text-[11.5px] text-ink-muted">{s.method}</div>
                    </td>
                    <td className="px-3 py-3">
                      <input
                        value={r.a ?? ""}
                        onChange={(e) => set(s.id, { a: e.target.value })}
                        placeholder="Record observed value / outcome…"
                        className="w-full rounded-md border border-field-editable-line bg-field-editable-bg px-2.5 py-1.5 font-serif text-[13.5px] text-ink placeholder:italic placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                      <button
                        type="button"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-primary"
                      >
                        <Camera className="size-3.5" strokeWidth={1.6} aria-hidden />
                        Attach photo / printout
                      </button>
                      {r.r === "fail" && (
                        <div className="mt-2.5 rounded-md border border-return-fg border-l-[3px] bg-return-bg/50 p-3">
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-return-fg">
                            <CircleX className="size-3.5" strokeWidth={2} aria-hidden />
                            Deviation raised · DEV-{String(idx + 1).padStart(3, "0")}
                          </div>
                          <textarea
                            rows={3}
                            value={r.dev ?? ""}
                            onChange={(e) => set(s.id, { dev: e.target.value })}
                            placeholder="Describe the deviation, immediate action, and impact on the requirement…"
                            className="mt-2 w-full resize-none rounded-md border border-return-fg/30 bg-surface px-2.5 py-2 text-[12.5px] leading-relaxed text-ink focus:border-return-fg focus:outline-none"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10.5px] text-ink-secondary">Classification:</span>
                            {DEV_CLASSES.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => set(s.id, { cls: c })}
                                className={cn(
                                  "mono-id rounded-[5px] border px-2 py-0.5 text-[10.5px]",
                                  r.cls === c
                                    ? "border-return-fg bg-surface font-semibold text-return-fg"
                                    : "border-line-strong bg-surface text-ink-secondary",
                                )}
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="inline-flex overflow-hidden rounded-md border border-line-strong">
                        <button
                          type="button"
                          onClick={() => mark(s.id, "pass")}
                          className={cn(
                            "flex items-center gap-1 border-r border-line-strong px-2.5 py-1.5 text-[11.5px] font-semibold",
                            r.r === "pass"
                              ? "bg-signed-fg text-white"
                              : "bg-surface text-ink-muted hover:bg-bg-app",
                          )}
                        >
                          <Check className="size-3.5" strokeWidth={2} aria-hidden />
                          Pass
                        </button>
                        <button
                          type="button"
                          onClick={() => mark(s.id, "fail")}
                          className={cn(
                            "flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-semibold",
                            r.r === "fail"
                              ? "bg-return-fg text-white"
                              : "bg-surface text-ink-muted hover:bg-bg-app",
                          )}
                        >
                          <CircleX className="size-3.5" strokeWidth={2} aria-hidden />
                          Fail
                        </button>
                      </div>
                      {!r.r && (
                        <div className="mono-id mt-1.5 text-[10px] text-ink-muted">pending</div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <aside className="hidden w-[312px] shrink-0 overflow-auto border-l border-hairline bg-surface px-4 py-5 lg:block">
          <div className="ui-micro text-ink-muted">Execution status</div>
          <div className="mt-3 flex items-center gap-4">
            <div className="relative size-24 shrink-0">
              <svg width="96" height="96" className="-rotate-90">
                <circle cx="48" cy="48" r="42" fill="none" stroke="var(--hairline)" strokeWidth="9" />
                <circle
                  cx="48"
                  cy="48"
                  r="42"
                  fill="none"
                  stroke={fail > 0 ? "var(--prog-fg)" : "var(--signed-fg)"}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ring.C}
                  strokeDashoffset={ring.offset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <b className="text-[22px] font-bold leading-none text-ink">{pct}%</b>
                <span className="mono-id mt-0.5 text-[10px] text-ink-muted">
                  {done}/{total}
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <Kpi label="Passed" value={pass} tone="signed" />
              <Kpi label="Failed" value={fail} tone="return" />
              <Kpi label="Pending" value={total - done} tone="muted" last />
            </div>
          </div>

          <div className="ui-micro mt-5 text-ink-muted">
            Deviations{" "}
            {devs.length > 0 && (
              <span className="mono-id ml-1 rounded-sm bg-return-bg px-1.5 py-0.5 text-[10px] text-return-fg">
                {devs.length} open
              </span>
            )}
          </div>
          {devs.length === 0 ? (
            <p className="mt-2 text-[12px] text-ink-muted">
              None raised. Failing a step opens a deviation here.
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {devs.map((s, i) => (
                <li
                  key={s.id}
                  className="rounded-md border border-hairline border-l-[3px] border-l-return-fg bg-surface p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono-id text-[11.5px] font-semibold text-return-fg">
                      DEV-{String(V2_EXEC_STEPS.indexOf(s) + 1).padStart(3, "0")}
                    </span>
                    <span className="mono-id rounded-[5px] bg-return-bg px-1.5 py-0.5 text-[10px] text-return-fg">
                      {rec[s.id]?.cls ?? "Minor"}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-ink">
                    {s.id} · {s.step}
                  </div>
                  <div className="mt-1 text-[11px] text-ink-muted">Open · under investigation</div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 border-t border-hairline pt-4">
            <div className="ui-micro text-ink-muted">Execution sign-off</div>
            <p className="mt-1 text-[11.5px] text-ink-muted">
              Signed in the field on completion — distinct from pre-approval and final QA approval.
            </p>
            <div className="mt-3 rounded-md border border-dashed border-line-strong p-3">
              <div className="mono-id text-[10.5px] text-ink-muted">Executed by · Qualification Engineer</div>
              <div className="font-serif text-[14px] font-semibold text-ink">L. Reyes</div>
              <div className="mono-id mt-1 text-[10.5px] text-ink-muted">2026-06-05 · in progress</div>
            </div>
            <div className="mt-2 rounded-md border border-dashed border-line-strong p-3">
              <div className="mono-id text-[10.5px] text-ink-muted">Witnessed by · Quality Assurance</div>
              <div className="font-serif text-[14px] italic text-ink-muted">Pending</div>
            </div>
          </div>

          <Button variant="primary" className="mt-4 w-full" disabled={done < total}>
            <PenLine className="size-4" strokeWidth={1.75} aria-hidden />
            {done < total
              ? `Complete all ${total} steps`
              : fail > 0
                ? "Submit with deviations"
                : "Submit execution"}
          </Button>
          <p className="mono-id mt-2 text-center text-[10px] text-ink-muted">
            → routes to VSR drafting &amp; final approval
          </p>
        </aside>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  tone,
  last,
}: {
  label: string;
  value: number;
  tone: "signed" | "return" | "muted";
  last?: boolean;
}) {
  const cls =
    tone === "signed" ? "text-signed-fg" : tone === "return" ? "text-return-fg" : "text-ink-muted";
  const Icon = tone === "signed" ? Check : tone === "return" ? CircleX : Minus;
  return (
    <div
      className={cn(
        "flex items-center justify-between py-2 text-[12.5px]",
        !last && "border-b border-hairline",
      )}
    >
      <span className={cn("flex items-center gap-1.5", cls)}>
        <Icon className="size-3.5" strokeWidth={tone === "muted" ? 1.8 : 2} aria-hidden />
        {label}
      </span>
      <b className={cn("mono-id text-[14px]", cls)}>{value}</b>
    </div>
  );
}
