"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { V2WizardShell } from "./V2WizardShell";
import { V2SpecFieldRow } from "./V2SpecFieldRow";
import { Button } from "@/components/ui/button";
import { V2_DEMO_RUN_ID, V2_MOCK_SPEC_ROWS, type V2MockSpecRow } from "@/lib/v2/wizard-mock";

export function V2VerifyStep({ runId = V2_DEMO_RUN_ID }: { runId?: string }) {
  const [rows, setRows] = useState<V2MockSpecRow[]>(V2_MOCK_SPEC_ROWS);

  const confirmed = useMemo(
    () => rows.filter((r) => r.status === "confirmed").length,
    [rows],
  );
  const gapCount = useMemo(() => rows.filter((r) => r.status === "gap").length, [rows]);

  function updateRow(key: string, patch: Partial<V2MockSpecRow>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  return (
    <V2WizardShell currentStep={2}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="ui-title text-ink">Confirm the extracted specification</h1>
          <p className="ui-body mt-1.5 text-ink-secondary">
            Nothing is drafted until you lock. Review citations, edit values, and mark gaps.
          </p>
        </div>
        <span className="mono-id rounded-sm bg-primary-tint px-2.5 py-1 text-primary">
          {confirmed} of {rows.length} confirmed
        </span>
      </div>

      <div className="mt-6 rounded-md border border-hairline bg-surface p-5 shadow-[var(--shadow-card)]">
        {rows.map((row) => (
          <V2SpecFieldRow
            key={row.key}
            row={row}
            onChange={(value) => updateRow(row.key, { value })}
            onStatus={(status) => updateRow(row.key, { status })}
          />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <span className="ui-body text-ink-secondary">
          {gapCount} gap{gapCount === 1 ? "" : "s"} will be collected next
        </span>
        <Button variant="primary" asChild>
          <Link href={`/v2/gaps?run=${encodeURIComponent(runId)}`}>Lock specifications</Link>
        </Button>
      </div>
    </V2WizardShell>
  );
}
