import type { RoutedDocument } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import { StepItem } from "./StepItem";

// The most proximate prerequisite, shown as "unlocks after …" on Locked steps.
function prereqLabel(doc: RoutedDocument): string | undefined {
  if (doc.dependsOn.length === 0) return undefined;
  return doc.dependsOn[doc.dependsOn.length - 1].toUpperCase();
}

export function WorkflowRail({
  documents,
  state,
}: {
  documents: RoutedDocument[];
  state: WorkflowState;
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
