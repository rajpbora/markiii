"use client";

import { cn } from "@/lib/utils";
import type { V2MockSpecRow, V2SpecRowStatus } from "@/lib/v2/wizard-mock";
import { Input } from "@/components/ui/input";

const STATUS_LABEL: Record<V2SpecRowStatus, { label: string; cls: string }> = {
  confirmed: { label: "Confirmed", cls: "text-signed-fg bg-signed-bg" },
  review: { label: "Needs review", cls: "text-await-fg bg-await-bg" },
  editing: { label: "Editing", cls: "text-prog-fg bg-prog-bg" },
  gap: { label: "Gap", cls: "text-return-fg bg-return-bg" },
};

export function V2SpecFieldRow({
  row,
  onChange,
  onStatus,
}: {
  row: V2MockSpecRow;
  onChange?: (value: string) => void;
  onStatus?: (status: V2SpecRowStatus) => void;
}) {
  const badge = STATUS_LABEL[row.status];
  const isGap = row.status === "gap";
  const isEditing = row.status === "editing";

  return (
    <div className="grid grid-cols-[220px_1fr_150px] items-start gap-4 border-b border-hairline py-3 last:border-b-0">
      <div className="pt-1">
        <div className="ui-label font-medium text-ink">{row.label}</div>
        {row.citation && (
          <span className="mono-id mt-1 inline-flex rounded-sm bg-primary-tint px-1.5 py-0.5 text-[10.5px] text-primary">
            &lt;source: {row.citation}&gt;
          </span>
        )}
      </div>

      <div className="min-w-0 pt-0.5">
        {isGap ? (
          <span className="mono-id rounded-sm border border-dashed border-line-strong px-2 py-1.5 text-[12px] text-return-fg">
            [GAP — collect in step 3]
          </span>
        ) : isEditing && onChange ? (
          <Input
            value={row.value}
            onChange={(e) => onChange(e.target.value)}
            className="h-[36px] bg-field-editable-bg font-serif text-[15px]"
          />
        ) : (
          <span className="font-serif text-[15px] text-ink">{row.value}</span>
        )}
      </div>

      <div className="flex flex-col items-end gap-1.5 pt-0.5">
        <span className={cn("mono-id rounded-sm px-2 py-[3px] text-[11px]", badge.cls)}>
          {badge.label}
        </span>
        {onStatus && !isGap && (
          <div className="flex gap-1">
            {row.status !== "confirmed" && (
              <button
                type="button"
                onClick={() => onStatus("confirmed")}
                className="text-[11px] font-semibold text-primary hover:underline"
              >
                Confirm
              </button>
            )}
            {row.status !== "editing" && (
              <button
                type="button"
                onClick={() => onStatus("editing")}
                className="text-[11px] font-semibold text-ink-muted hover:underline"
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
