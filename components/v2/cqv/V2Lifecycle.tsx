import { ArrowDown, ArrowRight, Check } from "lucide-react";
import { V2AppShell } from "@/components/v2/shell/V2AppShell";

function FlowNode({
  code,
  name,
  tag,
  tone = "default",
  width = 132,
}: {
  code: string;
  name: string;
  tag?: string;
  tone?: "default" | "decision" | "terminal" | "init";
  width?: number;
}) {
  const styles = {
    default: "border-hairline bg-surface text-primary",
    decision: "border-prog-bg bg-prog-bg text-prog-fg",
    terminal: "border-signed-bg bg-signed-bg text-signed-fg",
    init: "border-primary-tint bg-primary-tint text-primary",
  }[tone];

  return (
    <div
      className={`shrink-0 rounded-md border px-3 py-2 shadow-[var(--shadow-card)] ${styles}`}
      style={{ width }}
    >
      <div className="mono-id text-[10px] font-semibold">{code}</div>
      <div className="mt-0.5 text-[11.5px] font-semibold leading-tight text-ink">{name}</div>
      {tag && <div className="mono-id mt-1 text-[9px] opacity-90">{tag}</div>}
    </div>
  );
}

function FlowArrow({ down }: { down?: boolean }) {
  const Icon = down ? ArrowDown : ArrowRight;
  return (
    <span className="flex shrink-0 items-center justify-center text-line-strong">
      <Icon className="size-4" strokeWidth={1.8} aria-hidden />
    </span>
  );
}

export function V2Lifecycle() {
  return (
    <V2AppShell
      equipmentContext={
        <>
          CQV lifecycle <span className="font-semibold text-ink">· per-equipment flow</span>
        </>
      }
    >
      <div className="flex-1 overflow-auto px-8 py-7">
        <h1 className="ui-title text-ink">CQV lifecycle</h1>
        <p className="ui-body mt-1.5 max-w-2xl text-ink-secondary">
          Initiation defines scope; each equipment then runs the qualification cycle, with the CSV
          track in parallel — both merge into the VSR.
        </p>

        <div className="mt-6 grid items-stretch gap-5 lg:grid-cols-[150px_1fr]">
          <div className="flex flex-col gap-3 rounded-md bg-primary p-4 text-white shadow-[var(--shadow-card)]">
            <div className="grid size-8 place-items-center rounded-lg bg-white/15 text-sm font-bold">
              M
            </div>
            <div className="text-[14px] font-bold">CQV Manager</div>
            <p className="text-[11.5px] leading-relaxed text-white/80">Runs alongside every stage:</p>
            {[
              "Review documents",
              "Route for approval",
              "Resolve comments",
              "Coordinate stakeholders",
              "Track field execution",
            ].map((t) => (
              <div key={t} className="flex items-center gap-2 text-[11.5px]">
                <Check className="size-3" strokeWidth={2} aria-hidden />
                {t}
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <FlowNode
                code="START"
                name="Proposal / Project plan"
                tag="defines deliverable scope"
                tone="init"
                width={210}
              />
              <FlowArrow />
              <span className="text-[12px] italic text-ink-secondary">
                scope dictates the documents &amp; order below
              </span>
            </div>

            <div className="rounded-md border border-hairline bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="ui-micro text-ink-muted">Per-equipment cycle</div>
              <div className="mono-id mt-3 text-[10.5px] text-ink-muted">QUALIFICATION</div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <FlowNode code="URS" name="User Requirements" tag="defines tests" width={116} />
                <FlowArrow />
                <FlowNode code="IQ" name="Installation Q" tag="draft → pre-approve" width={116} />
                <FlowArrow />
                <FlowNode code="OQ" name="Operational Q" tag="draft → pre-approve" width={116} />
                <FlowArrow />
                <FlowNode code="EXEC" name="Field execution" tag="results · deviations" tone="init" width={116} />
                <FlowArrow />
                <FlowNode code="PQ" name="Performance Q" tag="if process-critical" tone="decision" width={116} />
                <FlowArrow />
                <FlowNode code="RTM" name="Traceability Matrix" tag="derived" width={116} />
                <FlowArrow />
                <FlowNode code="VSR" name="Validation Summary" tag="final approval" tone="terminal" width={116} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-ink-secondary">
                <span className="mono-id rounded-sm border border-hairline px-2 py-0.5">RTM · derived</span>
                <span>traces every URS requirement → IQ/OQ/PQ test → result, feeding the VSR</span>
              </div>

              <div className="my-4 h-px bg-hairline" />

              <div className="mono-id text-[10.5px] text-ink-muted">CSV TRACK (PARALLEL)</div>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <FlowNode code="URS" name="User Requirements" width={104} />
                <FlowArrow />
                <FlowNode code="CSV" name="Computer System Val." tag="Annex 11" tone="decision" width={116} />
                <FlowArrow />
                <FlowNode code="VSR" name="Validation Summary" tag="merge" tone="terminal" width={116} />
              </div>
            </div>

            <div className="rounded-md border border-hairline bg-primary-tint/40 p-4">
              <div className="ui-micro text-primary">QualForge Core 6 (demo)</div>
              <p className="mt-2 text-[13px] text-ink-secondary">
                This product implements URS → IQ → OQ → PQ → RTM (derived) → VSR. DQ and CSV appear in
                the dependency graph as deferred nodes — visible, not drafted in the MVP.
              </p>
            </div>
          </div>
        </div>
      </div>
    </V2AppShell>
  );
}
