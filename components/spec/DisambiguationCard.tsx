"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Disambiguation } from "@/lib/schemas/equipmentSpec";

// The follow-up the discoverer asks when the model/config is ambiguous (playbook
// §6 / the demo's disambiguation question). Answering it re-extracts for the
// chosen model.

export function DisambiguationCard({
  disambiguation,
  busy,
  onResolve,
}: {
  disambiguation: Disambiguation;
  busy: boolean;
  onResolve: (model: string) => void;
}) {
  const [choice, setChoice] = useState<string | null>(null);

  return (
    <div className="rounded-md border border-await-fg/30 bg-await-bg/40 p-5">
      <div className="flex items-center gap-2">
        <HelpCircle className="size-[18px] text-await-fg" strokeWidth={1.75} aria-hidden />
        <span className="ui-h3 text-ink">One question before we extract specs</span>
      </div>
      <p className="ui-body mt-2 text-ink-secondary">{disambiguation.question}</p>

      <div className="mt-4 flex flex-col gap-2">
        {disambiguation.options.map((opt) => (
          <label
            key={opt}
            className={`flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2.5 transition-colors ${
              choice === opt
                ? "border-primary bg-primary-tint"
                : "border-hairline bg-surface hover:border-line-strong"
            }`}
          >
            <input
              type="radio"
              name="disambiguation"
              value={opt}
              checked={choice === opt}
              onChange={() => setChoice(opt)}
              className="accent-[var(--primary)]"
            />
            <span className="ui-body text-ink">{opt}</span>
          </label>
        ))}
      </div>

      <div className="mt-4">
        <Button
          onClick={() => choice && onResolve(choice)}
          disabled={!choice || busy}
        >
          {busy ? "Extracting…" : "Use this model"}
        </Button>
      </div>
    </div>
  );
}
