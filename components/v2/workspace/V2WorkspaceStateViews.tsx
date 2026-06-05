"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LoaderCircle, Lock, Undo2 } from "lucide-react";
import type { RoutedDocument } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import { StatusBadge } from "@/components/workflow/StatusBadge";
import { Button } from "@/components/ui/button";
import { V2_EQUIPMENT_LABEL, getV2MockRouting } from "@/lib/v2/workspace-mock";
import {
  getV2WorkspaceStatePreset,
  type V2WorkspaceStatePreset,
} from "@/lib/v2/workspace-state-mock";
import { V2WorkspaceStateShell } from "./V2WorkspaceStateShell";

const DOCUMENTS = getV2MockRouting();

function LockedCard({
  doc,
  workflow,
}: {
  doc?: RoutedDocument;
  workflow: WorkflowState;
}) {
  const unsigned = (doc?.dependsOn ?? []).filter(
    (d) => workflow.docs[d]?.status !== "Signed",
  );
  const prereq = unsigned.length ? unsigned[unsigned.length - 1].toUpperCase() : "its prerequisites";
  return (
    <div className="qf-fade-in mx-auto mt-10 max-w-[640px] rounded-md border border-hairline bg-surface p-10 text-center shadow-card">
      <span className="mx-auto mb-3.5 grid size-[46px] place-items-center rounded-full bg-locked-bg text-locked-fg">
        <Lock className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <h2 className="ui-h2 text-ink">{doc?.name ?? "Document"} is locked</h2>
      <p className="mt-2 text-[13.5px] text-ink-secondary">
        This step unlocks once <span className="font-semibold">{prereq}</span>{" "}
        {unsigned.length > 1 ? "are" : "is"} signed.
      </p>
      <p className="mono-id mt-3.5 text-ink-muted">
        All steps remain visible — act on them in order.
      </p>
      <p className="mono-id mt-4 text-ink-muted">Responsible · IQ → Quality Assurance</p>
    </div>
  );
}

function GeneratingView() {
  return (
    <article className="qf-fade-in w-full rounded-xs border border-hairline bg-paper p-10 shadow-doc">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="mono-id text-ink-muted">IQ · Qualification document</span>
        <StatusBadge status="InProgress" />
      </div>
      <h1 className="doc-title mt-3 text-ink">Installation Qualification</h1>
      <div className="mt-3 flex items-center gap-2 text-[13px] text-prog-fg">
        <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} aria-hidden />
        Drafting from verified spec…
      </div>
      <div className="mt-6 h-px bg-hairline" />
      <div className="mt-6 flex flex-col gap-6">
        {[0, 1, 2].map((block) => (
          <div key={block} className="flex flex-col gap-2.5">
            {[45, 100, 92, 70].map((w, i) => (
              <div
                key={i}
                className="h-3.5 animate-pulse rounded bg-hairline"
                style={{ width: `${w - i * 8}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </article>
  );
}

function ReturnedView() {
  const reason =
    "IQ-005 references 316L material certs, but the spec field is still flagged “Confirm w/ vendor.” Please verify the material certificate before re-submitting. Downstream steps are re-locked until IQ is re-signed.";

  return (
    <article className="qf-fade-in w-full rounded-xs border border-hairline bg-paper p-10 shadow-doc">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="mono-id text-ink-muted">IQ · Qualification document</span>
        <StatusBadge status="Returned" />
      </div>
      <h1 className="doc-title mt-3 text-ink">Installation Qualification</h1>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-secondary">
        <span>
          Equipment <span className="mono-id text-ink">Sejong GRC-15S</span>
        </span>
        <span>
          Doc <span className="mono-id text-ink">QF-IQ-001</span>
        </span>
      </div>

      <div className="mt-5 rounded-md border border-return-fg/40 bg-return-bg/50 p-4">
        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-return-fg">
          <Undo2 className="size-4" strokeWidth={1.75} aria-hidden />
          Returned by S. Tan · Quality Assurance
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">{reason}</p>
      </div>

      <div className="mt-6 h-px bg-hairline" />
      <p className="mt-5 text-[14px] text-ink-secondary">
        Prerequisite: URS signed. Verify the press is installed and connected per specification.
      </p>

      <div className="mt-5 overflow-x-auto rounded-sm border border-hairline">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-line-strong bg-bg-app">
              <th className="px-3 py-2 font-mono text-[11px] font-medium text-ink-muted">ID</th>
              <th className="px-3 py-2 font-medium text-ink-secondary">Test step</th>
              <th className="px-3 py-2 font-medium text-ink-secondary">Method</th>
              <th className="px-3 py-2 font-medium text-ink-secondary">Acceptance</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-hairline">
              <td className="px-3 py-2 font-mono text-[11px]">IQ-001</td>
              <td className="px-3 py-2">Equipment identification</td>
              <td className="px-3 py-2 text-ink-secondary">Confirm make / model / serial vs PO</td>
              <td className="px-3 py-2">Matches PO (GRC-15S)</td>
            </tr>
            <tr className="bg-return-bg/40">
              <td className="px-3 py-2 font-mono text-[11px]">IQ-005</td>
              <td className="px-3 py-2">
                Documentation &amp; certs{" "}
                <span className="mono-id ml-1 rounded-sm bg-return-bg px-1.5 py-0.5 text-[10px] text-return-fg">
                  flagged
                </span>
              </td>
              <td className="px-3 py-2 text-ink-secondary">Manuals, calibration &amp; 316L certs</td>
              <td className="px-3 py-2">All present</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="secondary">View change request</Button>
        <Button variant="primary" asChild>
          <Link href="/v2/workspace?run=run-sejong-demo">Address &amp; re-submit</Link>
        </Button>
      </div>
    </article>
  );
}

export function V2WorkspaceStatePage({ preset }: { preset: V2WorkspaceStatePreset }) {
  const bundle = getV2WorkspaceStatePreset(preset);
  const doc = DOCUMENTS.find((d) => d.id === bundle.selected);

  let canvas: ReactNode;
  if (preset === "locked") {
    canvas = <LockedCard doc={doc} workflow={bundle.workflow} />;
  } else if (preset === "generating") {
    canvas = <GeneratingView />;
  } else {
    canvas = <ReturnedView />;
  }

  return (
    <V2WorkspaceStateShell
      equipmentLabel={V2_EQUIPMENT_LABEL}
      documents={DOCUMENTS}
      workflow={bundle.workflow}
      selected={bundle.selected}
      signedCount={bundle.signedCount}
      audit={bundle.audit}
    >
      {canvas}
    </V2WorkspaceStateShell>
  );
}
