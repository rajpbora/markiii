"use client";

import { Lock, Pencil } from "lucide-react";
import type { FieldClass } from "@/lib/schemas/fieldEditability";
import { Citation, isGapMarker } from "./Citation";

// The form-view field language (design-guidelines §7.3). One component, four visually
// distinct classes so the SME can tell at a glance what they may touch:
//
//   editable          → tinted input on --field-editable-bg (type into it)
//   locked-from-spec  → serif value + 14px lock glyph + dotted underline (finished text)
//   system-generated  → serif body with a faint left margin tick (generated prose)
//   signature         → handled by <SignatureBlock>, not here
//
// The class is supplied by the document's field-editability map (derived in code, never
// LLM-authored), so affordance is auditable and consistent across every document.

export function DocField({
  label,
  value,
  fieldClass,
  placeholder,
  flag,
  onChange,
  onCommit,
}: {
  label?: string;
  value: string;
  fieldClass: FieldClass;
  placeholder?: string;
  flag?: string;
  onChange?: (next: string) => void;
  onCommit?: () => void;
}) {
  if (fieldClass === "editable") {
    return (
      <div className="group min-w-0">
        {label && (
          <div className="mono-id mb-1.5 flex items-center gap-1.5 text-ink-muted">
            {label}
            <Pencil
              className="ml-auto size-3 text-line-strong opacity-0 transition-opacity group-hover:opacity-100"
              strokeWidth={1.75}
              aria-hidden
            />
          </div>
        )}
        <input
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          onBlur={() => onCommit?.()}
          className="w-full rounded-sm border border-field-editable-line bg-field-editable-bg px-3 py-2 font-serif text-[15px] text-ink placeholder:italic placeholder:text-ink-muted focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/15"
        />
      </div>
    );
  }

  if (fieldClass === "locked-from-spec") {
    return (
      <div className="min-w-0">
        {label && <div className="mono-id mb-1.5 text-ink-muted">{label}</div>}
        <div className="flex min-h-[34px] items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 border-b border-dotted border-line-strong pb-0.5 font-serif text-[15px] text-ink"
            title="From verified spec — edit via change control."
          >
            <Lock className="size-3 text-ink-muted" strokeWidth={1.75} aria-hidden />
            {value || <span className="text-ink-muted">—</span>}
          </span>
          {flag && (
            <span className="mono-id rounded-sm bg-prog-bg px-1.5 py-0.5 text-[10.5px] text-prog-fg">
              {flag}
            </span>
          )}
        </div>
      </div>
    );
  }

  // system-generated — read-only generated value (with a left margin tick when standalone).
  return (
    <div className="min-w-0">
      {label && <div className="mono-id mb-1.5 text-ink-muted">{label}</div>}
      <div className="font-serif text-[15px] text-ink">
        {isGapMarker(value) ? (
          <Citation source={value} />
        ) : (
          value || <span className="text-ink-muted">—</span>
        )}
      </div>
    </div>
  );
}

/** A system-generated narrative paragraph — serif prose with the generated-region tick. */
export function GenBlock({ children }: { children: React.ReactNode }) {
  return (
    <p className="relative border-l-2 border-hairline py-0.5 pl-3.5 font-serif text-[15px] leading-[1.65] text-ink">
      {children}
    </p>
  );
}
