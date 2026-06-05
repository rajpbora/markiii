"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  GAP_FIELDS,
  GAP_GROUP_ORDER,
  GAP_GROUP_LABELS,
} from "@/lib/schemas/gaps";
import { GapFieldRow } from "./GapFieldRow";
import { GapActionBar } from "./GapActionBar";

// Wizard step 3 orchestrator (sibling of components/spec/SpecGate.tsx). Renders the
// derived gap checklist grouped by category, pre-filled from the locked spec, and
// persists via /api/save-gaps. Gaps are skippable — nothing here is gated.

interface InitialGaps {
  answers: Record<string, string>;
  na: Record<string, boolean>;
  prefilled: string[];
}

export function GapForm({
  runId,
  initial,
  workspaceHref = (id) => `/workspace?run=${encodeURIComponent(id)}`,
}: {
  runId: string;
  initial: InitialGaps;
  /** Override wizard navigation (e.g. v2 routes). */
  workspaceHref?: (runId: string) => string;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>(initial.answers ?? {});
  const [na, setNa] = useState<Record<string, boolean>>(initial.na ?? {});
  const prefilled = useMemo(() => new Set(initial.prefilled ?? []), [initial.prefilled]);

  const [savingDraft, setSavingDraft] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  const answeredCount = useMemo(
    () => GAP_FIELDS.filter((f) => !na[f.key] && (answers[f.key] ?? "").trim() !== "").length,
    [answers, na],
  );
  const naCount = useMemo(() => GAP_FIELDS.filter((f) => na[f.key]).length, [na]);

  function onChange(key: string, v: string) {
    setAnswers((a) => ({ ...a, [key]: v }));
    setSavedNote(null);
  }

  function onToggleNa(key: string) {
    setNa((n) => ({ ...n, [key]: !n[key] }));
    setSavedNote(null);
  }

  async function persist(status: "draft" | "submitted"): Promise<boolean> {
    setError(null);
    const res = await fetch("/api/save-gaps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ runId, answers, na, status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      return false;
    }
    return true;
  }

  async function onSaveDraft() {
    setSavingDraft(true);
    try {
      if (await persist("draft")) setSavedNote("Saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSavingDraft(false);
    }
  }

  async function onContinue() {
    setContinuing(true);
    try {
      if (await persist("submitted")) {
        router.push(workspaceHref(runId));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
      setContinuing(false);
    }
  }

  return (
    <div className="mt-6">
      <p className="ui-body text-ink-secondary">
        These inputs are site- and product-specific — a manufacturer brochure can&apos;t supply
        them. Fields pre-filled from the locked spec are marked; confirm them for your site.
        Anything left blank becomes a <span className="mono-id">[GAP]</span> marker in the
        generated documents.
      </p>

      <div className="mt-6 flex flex-col gap-6">
        {GAP_GROUP_ORDER.map((group) => {
          const fields = GAP_FIELDS.filter((f) => f.group === group);
          return (
            <section key={group} className="rounded-md border border-hairline bg-surface p-5 shadow-card">
              <h2 className="ui-micro text-ink-muted">{GAP_GROUP_LABELS[group]}</h2>
              <div className="mt-1">
                {fields.map((meta) => (
                  <GapFieldRow
                    key={meta.key}
                    meta={meta}
                    value={answers[meta.key] ?? ""}
                    na={!!na[meta.key]}
                    prefilled={prefilled.has(meta.key)}
                    onChange={(v) => onChange(meta.key, v)}
                    onToggleNa={() => onToggleNa(meta.key)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {error && <p className="ui-body mt-4 text-return-fg">{error}</p>}

      <GapActionBar
        total={GAP_FIELDS.length}
        answered={answeredCount}
        naCount={naCount}
        savingDraft={savingDraft}
        continuing={continuing}
        savedNote={savedNote}
        onSaveDraft={onSaveDraft}
        onContinue={onContinue}
      />
    </div>
  );
}
