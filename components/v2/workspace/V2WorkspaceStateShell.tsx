"use client";

import type { ReactNode } from "react";
import { Download } from "lucide-react";
import type { RoutedDocument, RequiredDoc } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import type { GeneratedDocId } from "@/lib/schemas/document";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import { AuditFeed, type AuditItem } from "@/components/activity/AuditFeed";
import { V2TopBar } from "@/components/v2/shell/V2TopBar";
import { V2UserMenu } from "@/components/v2/shell/V2UserMenu";
import { V2ProgressSegments } from "@/components/v2/shell/V2ProgressSegments";
import { DEFAULT_SIGNER_NAME } from "@/lib/workflow/signing";

export function V2WorkspaceStateShell({
  equipmentLabel,
  documents,
  additionalRequired,
  workflow,
  selected,
  signedCount,
  audit,
  children,
}: {
  equipmentLabel: string;
  documents: RoutedDocument[];
  additionalRequired?: RequiredDoc[];
  workflow: WorkflowState;
  selected: GeneratedDocId;
  signedCount: number;
  audit: AuditItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg-app">
      <V2TopBar
        equipmentContext={
          <>
            Qualifying <span className="font-semibold text-ink">{equipmentLabel}</span>
          </>
        }
        right={
          <>
            <div className="flex items-center gap-2.5">
              <span className="mono-id text-ink-secondary">{signedCount} of 6 signed</span>
              <V2ProgressSegments signed={signedCount} />
            </div>
            <button
              type="button"
              className="inline-flex h-[32px] items-center gap-1.5 rounded-sm border border-line-strong bg-paper px-3 text-[13px] font-medium text-ink-secondary"
              disabled
            >
              <Download className="size-3.5" strokeWidth={1.9} aria-hidden />
              Export all
            </button>
            <V2UserMenu />
          </>
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkflowRail
          documents={documents}
          additionalRequired={additionalRequired}
          state={workflow}
          selected={selected}
          onSelect={() => {}}
        />

        <main id="main" className="flex min-h-0 flex-1 justify-center overflow-auto px-7 py-9">
          <div className="w-full max-w-[760px]">{children}</div>
        </main>

        <aside className="hidden w-[var(--audit-w)] shrink-0 min-h-0 overflow-y-auto border-l border-hairline bg-surface px-4 py-5 lg:block">
          <div className="ui-micro text-ink-muted">Activity</div>
          <div className="mt-3">
            <AuditFeed items={audit} />
          </div>
          <div className="mt-5 border-t border-hairline pt-4">
            <div className="ui-micro text-ink-muted">Sign-off routing</div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-avatar-bg text-[11px] font-semibold text-primary">
                RB
              </span>
              <div className="min-w-0">
                <div className="text-[13px] text-ink">{DEFAULT_SIGNER_NAME}</div>
                <div className="text-[11px] text-ink-muted">Validation Lead</div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
