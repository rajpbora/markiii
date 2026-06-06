"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Globe, Loader2, Upload } from "lucide-react";
import { V2WizardShell } from "./V2WizardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { V2_WIZARD_PATHS } from "@/lib/v2/wizard-paths";

const DEMO_TEXT =
  "We just received a Sejong GRC-15S rotary tablet press for our solid-dose suite.";

export function V2IntakeStep() {
  const router = useRouter();
  const params = useSearchParams();
  const [brochureMode, setBrochureMode] = useState<"discover" | "upload">("discover");
  const [text, setText] = useState(DEMO_TEXT);
  const [brochure, setBrochure] = useState<File | null>(null);
  const [equipmentId, setEquipmentId] = useState<string | null>(null);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runId = params.get("run") ?? undefined;

  useEffect(() => {
    const id = params.get("equipmentId");
    const label = params.get("equipmentLabel");
    setEquipmentId(id);
    setEquipmentLabel(label);
    if (label) {
      setText(`We just received a ${label} and need to qualify it.`);
    }
  }, [params]);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/route-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, equipmentId, equipmentLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      if (!data.matched || !data.runId) {
        throw new Error("No matching activity in the rulebook for that input.");
      }

      const runId = data.runId as string;

      if (brochureMode === "upload" && brochure) {
        const form = new FormData();
        form.append("runId", runId);
        form.append("file", brochure);
        const up = await fetch("/api/upload-brochure", { method: "POST", body: form });
        const upData = await up.json();
        if (up.ok && upData.text) {
          window.sessionStorage.setItem(`qf-brochure-text-${runId}`, upData.text);
        }
      }

      router.push(V2_WIZARD_PATHS.verify(runId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <V2WizardShell currentStep={1} runId={runId}>
      <h1 className="ui-title text-ink">What equipment did you receive?</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">
        Describe what arrived on site. QualForge routes the activity, creates a run, and
        extracts the manufacturer specification for you to confirm.
      </p>

      <div className="mt-6 rounded-md border border-hairline bg-surface p-5 shadow-[var(--shadow-card)]">
        <label htmlFor="v2-intake-text" className="ui-label mb-1.5 block text-ink-secondary">
          Equipment description
        </label>
        <Textarea
          id="v2-intake-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[96px] bg-field-editable-bg"
        />

        {equipmentLabel && (
          <p className="mono-id mt-2 text-ink-muted">
            Equipment project · {equipmentLabel}
          </p>
        )}

        <div className="mt-6">
          <span className="ui-label mb-2 block text-ink-secondary">Brochure source</span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setBrochureMode("discover")}
              className={cn(
                "flex flex-col gap-2 rounded-md border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                brochureMode === "discover"
                  ? "border-primary bg-primary-tint"
                  : "border-hairline bg-paper hover:border-line-strong",
              )}
            >
              <Globe className="size-5 text-primary" strokeWidth={1.6} aria-hidden />
              <span className="text-[14px] font-semibold text-ink">Discover online</span>
              <span className="text-[12px] text-ink-secondary">
                Anthropic web_search finds the datasheet
              </span>
            </button>
            <button
              type="button"
              onClick={() => setBrochureMode("upload")}
              className={cn(
                "flex flex-col gap-2 rounded-md border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                brochureMode === "upload"
                  ? "border-primary bg-primary-tint"
                  : "border-hairline bg-paper hover:border-line-strong",
              )}
            >
              <Upload className="size-5 text-primary" strokeWidth={1.6} aria-hidden />
              <span className="text-[14px] font-semibold text-ink">Upload a brochure</span>
              <span className="text-[12px] text-ink-secondary">PDF / MD / text → Storage</span>
            </button>
          </div>
        </div>

        {brochureMode === "upload" && (
          <div className="mt-4">
            <label htmlFor="v2-brochure-file" className="ui-label mb-1.5 block text-ink-secondary">
              Brochure file
            </label>
            <Input
              id="v2-brochure-file"
              type="file"
              accept=".pdf,.md,.txt,.markdown"
              onChange={(e) => setBrochure(e.target.files?.[0] ?? null)}
              className="h-[38px]"
            />
          </div>
        )}
      </div>

      {error && (
        <p className="ui-body mt-4 text-return-fg" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <Button variant="primary" onClick={() => void submit()} disabled={loading || !text.trim()}>
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Routing activity…
            </>
          ) : (
            "Extract specifications"
          )}
        </Button>
      </div>
    </V2WizardShell>
  );
}
