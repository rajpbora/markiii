"use client";

import { Ban, FileDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { GapFieldMeta } from "@/lib/schemas/gaps";

// One gap field at the elicitation step (wizard step 3): an editable input for
// site/operational data the brochure can't supply, a "consumed by" chip showing
// which documents will use it, an optional regulatory help line, a "from datasheet"
// chip when the value was pre-filled from the locked spec, and a Mark-N/A toggle.
// Visual sibling of components/spec/SpecFieldRow.tsx.

const DOC_LABELS: Record<string, string> = {
  urs: "URS",
  iq: "IQ",
  oq: "OQ",
  pq: "PQ",
  dq: "DQ",
  csv: "CSV",
  rtm: "RTM",
  vsr: "VSR",
};

export function GapFieldRow({
  meta,
  value,
  na,
  prefilled,
  onChange,
  onToggleNa,
}: {
  meta: GapFieldMeta;
  value: string;
  na: boolean;
  prefilled: boolean;
  onChange: (v: string) => void;
  onToggleNa: () => void;
}) {
  const consumed = meta.consumedBy.map((d) => DOC_LABELS[d] ?? d.toUpperCase()).join(", ");

  return (
    <div className="grid grid-cols-[200px_1fr] items-start gap-4 border-b border-hairline py-3 last:border-b-0">
      <div className="pt-1.5">
        <div className="ui-label font-medium text-ink">{meta.label}</div>
        <div className="mono-id mt-1 text-ink-muted" title="Documents that consume this input">
          → {consumed}
        </div>
        {prefilled && (
          <span className="mono-id mt-1 inline-flex items-center gap-1 text-await-fg">
            <FileDown className="size-[12px]" strokeWidth={1.75} aria-hidden />
            from datasheet
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          {na ? (
            <span className="mono-id flex h-[36px] flex-1 items-center rounded-sm border border-dashed border-line-strong px-3 text-ink-muted">
              N/A — not applicable to this run
            </span>
          ) : (
            <GapInput meta={meta} value={value} onChange={onChange} />
          )}
          {meta.unit && !na && (
            <span className="ui-micro shrink-0 text-ink-muted">{meta.unit}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {meta.help && !na && (
            <span className="ui-micro text-ink-muted">{meta.help}</span>
          )}
          {prefilled && !na && (
            <span className="ui-micro text-ink-muted">Confirm for the site.</span>
          )}
          <button
            type="button"
            onClick={onToggleNa}
            aria-pressed={na}
            title="Mark not applicable"
            className={cn(
              "ml-auto inline-flex items-center gap-1 rounded-sm px-1.5 py-[3px] text-[11.5px] transition-colors",
              na ? "bg-primary text-white" : "text-ink-muted hover:bg-bg-app hover:text-primary",
            )}
          >
            <Ban className="size-[13px]" strokeWidth={1.75} aria-hidden />
            <span className="hidden sm:inline">{na ? "Marked N/A" : "Mark N/A"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function GapInput({
  meta,
  value,
  onChange,
}: {
  meta: GapFieldMeta;
  value: string;
  onChange: (v: string) => void;
}) {
  if (meta.kind === "select") {
    return (
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[36px] flex-1 rounded-sm border border-field-editable-line bg-field-editable-bg px-3 text-[14px] text-ink transition-shadow focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--primary-ring)]"
      >
        <option value="">— select —</option>
        {meta.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }

  if (meta.kind === "textarea") {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={meta.placeholder ?? "—"}
        className="flex-1 border-field-editable-line bg-field-editable-bg text-[14px]"
      />
    );
  }

  return (
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={meta.placeholder ?? "—"}
      className="flex-1 border-field-editable-line bg-field-editable-bg"
    />
  );
}
