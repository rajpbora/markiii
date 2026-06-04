"use client";

import type { RoutedDocument } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import { StepItem } from "./StepItem";

// The workflow rail (design-guidelines §5 / §7.2). All six Core-6 steps are always
// visible with live status; deferred DQ/CSV render greyed below. Selecting an actionable
// step opens it in the canvas. `unlockingId` drives the sign→unlock motion on the step
// that just activated.

// The most proximate prerequisite, shown as "unlocks after …" on Locked steps.
function prereqLabel(doc: RoutedDocument): string | undefined {
  if (doc.dependsOn.length === 0) return undefined;
  return doc.dependsOn[doc.dependsOn.length - 1].toUpperCase();
}

export function WorkflowRail({
  documents,
  state,
  selected,
  unlockingId,
  onSelect,
}: {
  documents: RoutedDocument[];
  state: WorkflowState;
  selected?: string;
  unlockingId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const core = documents.filter((d) => !d.isDeferred);
  const deferred = documents.filter((d) => d.isDeferred);

  return (
    <aside className="w-[var(--rail-w)] shrink-0 overflow-auto border-r border-hairline bg-surface px-3 py-4">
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

      {deferred.length > 0 && (
        <>
          <div className="mx-2 my-3 h-px bg-hairline" />
          <div className="ui-micro px-2 text-ink-muted">Deferred (modeled only)</div>
          <div className="mt-2 flex flex-col gap-1">
            {deferred.map((doc, i) => (
              <StepItem
                key={doc.id}
                index={core.length + i + 1}
                doc={doc}
                state={state.docs[doc.id]}
              />
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
