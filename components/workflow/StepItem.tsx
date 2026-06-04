"use client";

import { Lock } from "lucide-react";
import type { RoutedDocument } from "@/lib/agents/router";
import type { DocState, DocStatus } from "@/lib/workflow/stateMachine";
import { StatusBadge } from "./StatusBadge";
import { cn } from "@/lib/utils";

// design-guidelines §7.2: index (mono, muted) · name (Sans 14/600) · status badge.
// Active/selected rows carry a 3px primary left accent bar; deferred nodes render greyed.
// Locked rows are not actionable (design-guidelines §2 — visible but not clickable).
function nameColor(status: DocStatus): string {
  switch (status) {
    case "Signed":
      return "text-ink-secondary";
    case "Locked":
      return "text-ink-muted";
    default:
      return "text-ink";
  }
}

export function StepItem({
  index,
  doc,
  state,
  unlockAfter,
  selected,
  unlocking,
  onSelect,
}: {
  index: number;
  doc: RoutedDocument;
  state: DocState;
  unlockAfter?: string;
  selected?: boolean;
  unlocking?: boolean;
  onSelect?: (id: string) => void;
}) {
  const isActive = state.status === "Active";
  const isLocked = state.status === "Locked";
  const actionable = !isLocked && !state.isDeferred;
  const showBar = selected || isActive;

  return (
    <div
      role={actionable ? "button" : undefined}
      tabIndex={actionable ? 0 : undefined}
      onClick={actionable ? () => onSelect?.(doc.id) : undefined}
      onKeyDown={
        actionable
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect?.(doc.id);
              }
            }
          : undefined
      }
      className={cn(
        "relative flex gap-3 rounded-md px-3 py-3 transition-colors",
        selected ? "bg-active-bg" : isActive && "bg-active-bg/60",
        actionable && "cursor-pointer hover:bg-bg-app",
        state.isDeferred && "opacity-55",
        unlocking && "qf-unlock",
      )}
      aria-current={selected ? "step" : undefined}
      aria-label={`${doc.name} — ${state.status}`}
    >
      {showBar && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary",
            unlocking && "qf-unlock-bar",
          )}
        />
      )}
      <span className="mono-id mt-[2px] w-4 shrink-0 text-ink-muted">{index}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className={cn("text-[14px] font-semibold", nameColor(state.status))}>
            {doc.id.toUpperCase()}
          </span>
          {doc.isDerived && <span className="mono-id text-ink-muted">· derived</span>}
          {doc.isTerminal && <span className="mono-id text-ink-muted">· terminal</span>}
        </div>
        <div className="ui-label mt-0.5 text-ink-muted">{doc.name}</div>
        <div className="mt-2">
          <StatusBadge status={state.status} className={unlocking ? "qf-fade-in" : undefined} />
        </div>
        {isLocked && !state.isDeferred && unlockAfter && (
          <div className="mono-id mt-1.5 flex items-center gap-1 text-ink-muted">
            <Lock className="size-3" strokeWidth={1.75} aria-hidden />
            unlocks after {unlockAfter}
          </div>
        )}
        {state.isDeferred && (
          <div className="mono-id mt-1.5 text-ink-muted">
            deferred — modeled, not generated
          </div>
        )}
      </div>
    </div>
  );
}
