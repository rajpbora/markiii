"use client";

import { Clock } from "lucide-react";
import type { RoutedDocument, RequiredDoc } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import { StepItem } from "./StepItem";

// The workflow rail (design-guidelines §5 / §7.2). All six Core-6 steps are always
// visible with live status. Below them, every OTHER document the equipment requires is
// listed as "Required · Coming soon" — surfaced so the user sees the full obligation,
// but skipped (display-only, never actionable, never blocking). The list comes from
// `additionalRequired` (AI/Supabase-resolved); we fall back to the rulebook's deferred
// nodes when it isn't supplied. `unlockingId` drives the sign→unlock motion.

// The most proximate prerequisite, shown as "unlocks after …" on Locked steps.
function prereqLabel(doc: RoutedDocument): string | undefined {
  if (doc.dependsOn.length === 0) return undefined;
  return doc.dependsOn[doc.dependsOn.length - 1].toUpperCase();
}

function ComingSoonItem({ index, doc }: { index: number; doc: RequiredDoc }) {
  return (
    <div
      className="relative flex gap-3 rounded-md px-3 py-3 opacity-70"
      aria-label={`${doc.name} — required, coming soon`}
    >
      <span className="mono-id mt-[2px] w-4 shrink-0 text-ink-muted">{index}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[14px] font-semibold text-ink-muted">
            {doc.code.toUpperCase()}
          </span>
          {doc.standardRef && (
            <span className="mono-id text-ink-muted">· {doc.standardRef}</span>
          )}
        </div>
        <div className="ui-label mt-0.5 text-ink-muted">{doc.name}</div>
        <div className="mt-2">
          <span className="mono-id inline-flex items-center gap-1.5 rounded-sm bg-locked-bg px-2 py-[3px] text-locked-fg">
            <Clock className="size-[13px]" strokeWidth={1.75} aria-hidden />
            Coming soon
          </span>
        </div>
        {doc.rationale && (
          <div className="mono-id mt-1.5 text-ink-muted">{doc.rationale}</div>
        )}
      </div>
    </div>
  );
}

export function WorkflowRail({
  documents,
  state,
  additionalRequired,
  selected,
  unlockingId,
  onSelect,
}: {
  documents: RoutedDocument[];
  state: WorkflowState;
  additionalRequired?: RequiredDoc[];
  selected?: string;
  unlockingId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const core = documents.filter((d) => !d.isDeferred); // draftable Core-6

  // "Required · Coming soon": prefer the AI/Supabase-resolved list; otherwise derive
  // from the rulebook's deferred (non-mvp) nodes so the section is never empty.
  const comingSoon: RequiredDoc[] =
    additionalRequired && additionalRequired.length > 0
      ? additionalRequired
      : documents
          .filter((d) => d.isDeferred)
          .map((d) => ({
            code: d.id,
            name: d.name,
            draftable: false,
            rationale: "Modeled in the rulebook dependency graph; drafting deferred.",
          }));

  return (
    <aside className="w-[var(--rail-w)] shrink-0 min-h-0 overflow-y-auto border-r border-hairline bg-surface px-3 py-4">
      <div className="ui-micro px-2 text-ink-muted">Qualification workflow</div>
      <div className="mt-2 flex flex-col gap-1">
        {core.map((doc, i) => (
          <StepItem
            key={doc.id}
            index={i + 1}
            doc={doc}
            state={state.docs[doc.id]}
            unlockAfter={prereqLabel(doc)}
            selected={selected === doc.id}
            unlocking={unlockingId === doc.id}
            onSelect={onSelect}
          />
        ))}
      </div>

      {comingSoon.length > 0 && (
        <>
          <div className="mx-2 my-3 h-px bg-hairline" />
          <div className="ui-micro px-2 text-ink-muted">
            Required · Coming soon
          </div>
          <div className="ui-micro mt-1 px-2 text-[11px] leading-snug text-ink-muted/80">
            Required for this equipment — shown for completeness; drafting not yet
            available.
          </div>
          <div className="mt-2 flex flex-col gap-1">
            {comingSoon.map((doc, i) => (
              <ComingSoonItem key={doc.code} index={core.length + i + 1} doc={doc} />
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
