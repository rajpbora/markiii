"use client";

import { Check, Pencil, HelpCircle, Quote } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NEEDS_SME_REVIEW,
  type SpecFieldMeta,
  type SpecFieldStatus,
  type SpecValue,
  type SourceRef,
} from "@/lib/schemas/equipmentSpec";

// One spec field at the SME gate: editable value (tinted input) + a source
// citation chip + confirm / edit / mark-unknown controls. Design guidelines §7.3:
// an editable field looks like something you can type into; provenance is always
// visible; unknowns read as deliberate gaps, not silent blanks.

const STATUS_META: Record<SpecFieldStatus, { label: string; cls: string }> = {
  extracted: { label: "From brochure", cls: "text-await-fg bg-await-bg" },
  confirmed: { label: "Confirmed", cls: "text-signed-fg bg-signed-bg" },
  edited: { label: "Edited", cls: "text-prog-fg bg-prog-bg" },
  unknown: { label: NEEDS_SME_REVIEW, cls: "text-return-fg bg-return-bg" },
};

export function SpecFieldRow({
  meta,
  value,
  status,
  sourceRef,
  locked,
  onChange,
  onStatus,
}: {
  meta: SpecFieldMeta;
  value: SpecValue;
  status: SpecFieldStatus;
  sourceRef?: SourceRef;
  locked: boolean;
  onChange: (v: string) => void;
  onStatus: (s: SpecFieldStatus) => void;
}) {
  const isUnknown = status === "unknown";
  const badge = STATUS_META[status];

  return (
    <div className="grid grid-cols-[200px_1fr] items-start gap-4 border-b border-hairline py-3 last:border-b-0">
      <div className="pt-1.5">
        <div className="ui-label font-medium text-ink">{meta.label}</div>
        {sourceRef && (
          <a
            href={sourceRef.brochure_url}
            target="_blank"
            rel="noreferrer"
            className="mono-id mt-1 inline-flex items-center gap-1 text-ink-muted hover:text-primary"
            title={sourceRef.brochure_url}
          >
            <Quote className="size-[12px]" strokeWidth={1.75} aria-hidden />
            brochure{sourceRef.page != null ? ` p.${sourceRef.page}` : ""}
          </a>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          {isUnknown ? (
            <span className="mono-id flex h-[36px] flex-1 items-center rounded-sm border border-dashed border-line-strong px-3 text-return-fg">
              {NEEDS_SME_REVIEW}
            </span>
          ) : (
            <input
              value={value == null ? "" : String(value)}
              disabled={locked}
              onChange={(e) => onChange(e.target.value)}
              placeholder="—"
              className="h-[36px] flex-1 rounded-sm border px-3 text-[14px] text-ink transition-shadow placeholder:text-ink-muted focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--primary-ring)] disabled:opacity-70"
              style={{
                backgroundColor: locked ? "var(--surface)" : "var(--field-editable-bg)",
                borderColor: "var(--field-editable-line)",
              }}
            />
          )}
          {meta.unit && !isUnknown && (
            <span className="ui-micro shrink-0 text-ink-muted">{meta.unit}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className={cn("mono-id rounded-sm px-1.5 py-[2px]", badge.cls)}>
            {badge.label}
          </span>
          {!locked && (
            <div className="flex items-center gap-1">
              <FieldAction
                active={status === "confirmed"}
                onClick={() => onStatus("confirmed")}
                Icon={Check}
                label="Confirm"
              />
              <FieldAction
                active={status === "edited"}
                onClick={() => onStatus("edited")}
                Icon={Pencil}
                label="Edit"
              />
              <FieldAction
                active={status === "unknown"}
                onClick={() => onStatus("unknown")}
                Icon={HelpCircle}
                label="Mark unknown"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FieldAction({
  active,
  onClick,
  Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  Icon: typeof Check;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1 rounded-sm px-1.5 py-[3px] text-[11.5px] transition-colors",
        active
          ? "bg-primary text-white"
          : "text-ink-muted hover:bg-bg-app hover:text-primary",
      )}
    >
      <Icon className="size-[13px]" strokeWidth={1.75} aria-hidden />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
