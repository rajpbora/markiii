"use client";

import {
  CircleCheckBig,
  TriangleAlert,
  CircleX,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import type { ComplianceReview, ItemStatus, RequiredItem } from "@/lib/schemas/compliance";
import { isGapMarker } from "./Citation";
import { cn } from "@/lib/utils";

// The compliance panel (M7) — renders the reviewer's required-items checklist + the
// regulatory-notes prose panel beneath the document body in the form-view editor. A
// review is informational; it NEVER gates signing (only the signature gates). Statuses
// map to the status palette: present→signed (green), needs_sme_review→prog (amber),
// missing→return (red).

const STATUS_META: Record<
  ItemStatus,
  { label: string; Icon: typeof CircleCheckBig; fg: string; bg: string }
> = {
  present: { label: "Present", Icon: CircleCheckBig, fg: "text-signed-fg", bg: "bg-signed-bg" },
  needs_sme_review: { label: "Needs SME review", Icon: TriangleAlert, fg: "text-prog-fg", bg: "bg-prog-bg" },
  missing: { label: "Missing", Icon: CircleX, fg: "text-return-fg", bg: "bg-return-bg" },
};

function groupBySection(items: RequiredItem[]): [string, RequiredItem[]][] {
  const order: string[] = [];
  const map = new Map<string, RequiredItem[]>();
  for (const it of items) {
    if (!map.has(it.section)) {
      map.set(it.section, []);
      order.push(it.section);
    }
    map.get(it.section)!.push(it);
  }
  return order.map((s) => [s, map.get(s)!]);
}

export function CompliancePanel({
  review,
  loading,
  error,
  onRun,
}: {
  review: ComplianceReview | null;
  loading: boolean;
  error: string | null;
  onRun: () => void;
}) {
  return (
    <section className="qf-fade-in mt-8 rounded-md border border-hairline bg-surface p-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-active-bg text-primary" aria-hidden>
          <ShieldCheck className="size-[17px]" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="ui-h3 text-ink">Compliance review</h3>
          <div className="mono-id text-ink-muted">GAMP 5 · ASTM E2500-25 · EU GMP Annex 15</div>
        </div>
        {review && (
          <div className="flex items-center gap-2">
            <SummaryPill status="present" n={review.summary.present} />
            <SummaryPill status="needs_sme_review" n={review.summary.needs_sme_review} />
            <SummaryPill status="missing" n={review.summary.missing} />
          </div>
        )}
      </div>

      {!review && (
        <div className="mt-4">
          {error && <p className="mb-3 text-[13px] text-return-fg">{error}</p>}
          <button
            type="button"
            onClick={onRun}
            disabled={loading}
            className="inline-flex h-[36px] items-center gap-2 rounded-sm border border-line-strong bg-paper px-4 text-[13.5px] font-semibold text-ink transition-colors hover:bg-bg-app disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" strokeWidth={2} aria-hidden />
                Reviewing…
              </>
            ) : (
              <>
                <ShieldCheck className="size-4" strokeWidth={2} aria-hidden />
                Run compliance check
              </>
            )}
          </button>
          <p className="mono-id mt-2 text-ink-muted">
            Maps required items to the standards; never blocks signing.
          </p>
        </div>
      )}

      {review && (
        <div className="mt-4 flex flex-col gap-4">
          {groupBySection(review.required_items).map(([section, items]) => (
            <div key={section}>
              <div className="ui-micro text-ink-muted">{section}</div>
              <ul className="mt-1.5 flex flex-col gap-2">
                {items.map((it, i) => (
                  <ItemRow key={`${section}-${i}`} item={it} />
                ))}
              </ul>
            </div>
          ))}

          {review.regulatory_notes && (
            <div className="mt-1 rounded-sm border-l-2 border-primary/40 bg-bg-app px-3.5 py-3">
              <div className="ui-micro mb-1 text-ink-muted">Regulatory notes</div>
              <p className="text-[13px] leading-[1.6] text-ink-secondary">
                {review.regulatory_notes}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ItemRow({ item }: { item: RequiredItem }) {
  const meta = STATUS_META[item.status];
  const { Icon } = meta;
  return (
    <li className="flex gap-2.5 border-b border-hairline pb-2 last:border-0">
      <span className={cn("mt-0.5 shrink-0", meta.fg)} aria-hidden>
        <Icon className="size-[15px]" strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] text-ink">{item.requirement}</div>
        {item.detail && (
          <div
            className={cn(
              "mt-0.5 text-[12px]",
              isGapMarker(item.detail) ? "text-prog-fg" : "text-ink-secondary",
            )}
          >
            {item.detail}
          </div>
        )}
      </div>
      {item.reference && (
        <span className="mono-id shrink-0 whitespace-nowrap text-ink-muted">{item.reference}</span>
      )}
    </li>
  );
}

function SummaryPill({ status, n }: { status: ItemStatus; n: number }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-semibold", meta.bg, meta.fg)}
      title={meta.label}
    >
      <meta.Icon className="size-3" strokeWidth={2} aria-hidden />
      {n}
    </span>
  );
}
