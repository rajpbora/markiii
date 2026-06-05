"use client";

import { useState } from "react";
import Link from "next/link";
import { V2WizardShell } from "./V2WizardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GAP_GROUP_LABELS, V2_DEMO_RUN_ID, gapFieldsByGroup } from "@/lib/v2/wizard-mock";
import type { GapGroup } from "@/lib/schemas/gaps";

const GROUP_NEEDED_BY: Partial<Record<GapGroup, string>> = {
  utilities: "Needed by IQ",
  pq_recipe: "Needed by PQ",
  acceptance: "Needed by OQ/PQ",
  sops: "Site SOPs",
};

const DISPLAY_GROUPS: GapGroup[] = ["utilities", "pq_recipe", "acceptance", "sops"];

export function V2GapsStep({ runId = V2_DEMO_RUN_ID }: { runId?: string }) {
  const grouped = gapFieldsByGroup();
  const [answers, setAnswers] = useState<Record<string, string>>({});

  return (
    <V2WizardShell currentStep={3}>
      <h1 className="ui-title text-ink">A few details the brochure couldn&apos;t supply</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">
        Blanks carry a <span className="mono-id">[GAP]</span> marker into the draft. You can skip
        and carry gaps forward.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        {DISPLAY_GROUPS.map((group) => {
          const fields = grouped[group]?.slice(0, 2) ?? [];
          if (fields.length === 0) return null;
          return (
            <section
              key={group}
              className="rounded-md border border-hairline bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="ui-h3 text-ink">{GAP_GROUP_LABELS[group]}</h2>
                {GROUP_NEEDED_BY[group] && (
                  <span className="mono-id text-ink-muted">{GROUP_NEEDED_BY[group]}</span>
                )}
              </div>
              <div className="flex flex-col gap-3">
                {fields.map((field) => (
                  <div key={field.key}>
                    <label
                      htmlFor={`gap-${field.key}`}
                      className="ui-label mb-1.5 flex flex-wrap items-center gap-2 text-ink-secondary"
                    >
                      {field.label}
                      <span className="mono-id text-[10.5px] text-ink-muted">
                        → {field.consumedBy.map((d) => d.toUpperCase()).join(", ")}
                      </span>
                    </label>
                    {field.kind === "textarea" ? (
                      <Textarea
                        id={`gap-${field.key}`}
                        value={answers[field.key] ?? ""}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="min-h-[72px] bg-field-editable-bg"
                      />
                    ) : (
                      <Input
                        id={`gap-${field.key}`}
                        value={answers[field.key] ?? ""}
                        onChange={(e) =>
                          setAnswers((a) => ({ ...a, [field.key]: e.target.value }))
                        }
                        placeholder={field.placeholder}
                        className="h-[38px] bg-field-editable-bg"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <Button variant="ghost" asChild>
          <Link href={`/v2/workspace?run=${encodeURIComponent(runId)}`}>
            Skip — carry gaps into draft
          </Link>
        </Button>
        <Button variant="primary" asChild>
          <Link href={`/v2/workspace?run=${encodeURIComponent(runId)}`}>
            Generate qualification documents
          </Link>
        </Button>
      </div>
    </V2WizardShell>
  );
}
