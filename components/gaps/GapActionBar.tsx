"use client";

import { ListChecks, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// Sticky footer for the gap-elicitation step (wizard step 3), sibling of
// components/spec/LockSpecBar.tsx. Gaps are skippable — neither button is gated on
// completion. "Save draft" persists progress; "Continue to generation" records the
// review and advances. The remaining blanks become [GAP] markers downstream.

export function GapActionBar({
  total,
  answered,
  naCount,
  savingDraft,
  continuing,
  savedNote,
  onSaveDraft,
  onContinue,
}: {
  total: number;
  answered: number;
  naCount: number;
  savingDraft: boolean;
  continuing: boolean;
  savedNote: string | null;
  onSaveDraft: () => void;
  onContinue: () => void;
}) {
  const remaining = Math.max(0, total - answered - naCount);
  const busy = savingDraft || continuing;

  return (
    <div className="sticky bottom-0 mt-8 rounded-md border border-line-strong bg-surface p-5 shadow-card">
      <div className="flex items-start gap-2">
        <ListChecks className="mt-0.5 size-[18px] text-ink-secondary" strokeWidth={1.75} aria-hidden />
        <p className="ui-body text-ink-secondary">
          {answered} of {total} provided
          {naCount > 0 ? ` · ${naCount} marked N/A` : ""}.
          {remaining > 0 && (
            <span className="text-ink-muted">
              {" "}
              The remaining {remaining} become{" "}
              <span className="mono-id">[GAP]</span> markers you can fill in the document editor —
              that&apos;s allowed.
            </span>
          )}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={onSaveDraft} disabled={busy}>
          {savingDraft ? "Saving…" : "Save draft"}
        </Button>
        <Button onClick={onContinue} disabled={busy}>
          {continuing ? "Saving…" : "Continue to generation"}
          <ArrowRight aria-hidden />
        </Button>
        {savedNote && <span className="ui-label text-ink-muted">{savedNote}</span>}
      </div>
    </div>
  );
}
