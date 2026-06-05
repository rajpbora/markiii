"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import type { RoutedDocument, RequiredDoc, MatchMethod } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";

interface RouteResponse {
  matched: boolean;
  runId?: string;
  routing: {
    documents: RoutedDocument[];
    activityLabel: string | null;
    standards: string[];
    matchedTriggers: string[];
    additionalRequired: RequiredDoc[];
    matchMethod: MatchMethod;
    extractedEquipment: { label: string } | null;
  };
  order?: string[];
  initialState?: WorkflowState;
  error?: string;
}

const DEMO = "we just received a Sejong rotary tablet press for our lab";

export default function IntakePage() {
  const router = useRouter();
  const [text, setText] = useState(DEMO);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RouteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [equipmentId, setEquipmentId] = useState<string | null>(null);
  const [equipmentLabel, setEquipmentLabel] = useState<string | null>(null);
  const [brochure, setBrochure] = useState<File | null>(null);

  // Read the equipment this intake belongs to (set when arriving from the dashboard).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setEquipmentId(params.get("equipmentId"));
    const label = params.get("equipmentLabel");
    setEquipmentLabel(label);
    if (label) setText(`We just received a ${label} and need to qualify it.`);
  }, []);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/route-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, equipmentId, equipmentLabel }),
      });
      const data = (await res.json()) as RouteResponse;
      if (!res.ok) {
        setError(data.error ?? "Request failed");
        setResult(null);
      } else if (!data.matched) {
        setError("No matching activity in the rulebook for that input.");
        setResult(null);
      } else {
        setResult(data);
        if (data.runId) {
          // If a brochure was attached, upload + parse it now and stash the text so
          // the verify step extracts from it (skipping web_search).
          if (brochure) {
            try {
              const form = new FormData();
              form.append("runId", data.runId);
              form.append("file", brochure);
              const up = await fetch("/api/upload-brochure", { method: "POST", body: form });
              const upData = await up.json();
              if (up.ok && upData.text) {
                window.sessionStorage.setItem(`qf-brochure-text-${data.runId}`, upData.text);
              }
            } catch {
              // Non-fatal: fall back to web_search discovery.
            }
          }
          router.push(`/verify?run=${data.runId}`);
          return; // keep the spinner up through navigation
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const routed = result?.matched && result.initialState ? result : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-[var(--topbar-h)] shrink-0 items-center justify-between border-b border-hairline bg-surface px-6">
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-[22px] w-[22px] rounded-sm bg-primary"
          />
          <span className="ui-h3 text-ink">QualForge</span>
        </div>
        {routed?.routing.activityLabel && (
          <span className="ui-label text-ink-muted">
            {routed.routing.activityLabel}
          </span>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        {routed?.initialState && (
          <WorkflowRail
            documents={routed.routing.documents}
            additionalRequired={routed.routing.additionalRequired}
            state={routed.initialState}
          />
        )}

        <main className="flex-1 overflow-auto px-6 py-12">
          <div className="mx-auto max-w-[640px]">
            <h1 className="ui-title text-ink">Equipment intake</h1>
            <p className="ui-body mt-2 text-ink-secondary">
              Tell us what equipment you received. The deterministic rulebook decides
              the qualification document set and its dependency order — the model
              never does.
            </p>

            <label htmlFor="intake" className="ui-micro mt-8 block text-ink-muted">
              What did you receive?
            </label>
            <Textarea
              id="intake"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-2"
              rows={3}
            />

            <div className="mt-5">
              <label htmlFor="brochure" className="ui-micro block text-ink-muted">
                Have the brochure or manual? Upload it (PDF or Markdown) to skip web search.
              </label>
              <input
                id="brochure"
                type="file"
                accept=".pdf,.md,.markdown,.txt,application/pdf,text/markdown,text/plain"
                onChange={(e) => setBrochure(e.target.files?.[0] ?? null)}
                className="ui-body mt-2 block text-ink-secondary"
              />
              {brochure && (
                <span className="mono-id mt-1 block text-ink-muted">
                  attached: {brochure.name} — specs will be extracted from this file
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button onClick={submit} disabled={loading || !text.trim()}>
                {loading ? "Routing…" : "Begin qualification"}
              </Button>
              {routed?.routing.matchedTriggers.length ? (
                <span className="mono-id text-ink-muted">
                  matched triggers: {routed.routing.matchedTriggers.join(", ")}
                </span>
              ) : routed?.routing.matchMethod === "ai" ? (
                <span className="mono-id text-ink-muted">
                  matched by AI{routed.routing.extractedEquipment?.label
                    ? `: ${routed.routing.extractedEquipment.label}`
                    : ""}
                </span>
              ) : routed?.routing.matchMethod === "fallback" ? (
                <span className="mono-id text-ink-muted">
                  matched by generic equipment-intake fallback
                </span>
              ) : null}
            </div>

            {error && <p className="ui-body mt-4 text-return-fg">{error}</p>}

            {routed && (
              <div className="mt-10 rounded-md border border-hairline bg-surface p-5 shadow-card">
                <div className="ui-h3 text-ink">Routing result</div>
                <p className="ui-body mt-1 text-ink-secondary">
                  The Core-6 set is returned in dependency order. Only URS is Active;
                  the rest stay Locked until their prerequisites are signed. DQ &amp;
                  CSV are deferred — modeled in the graph, not generated.
                </p>
                <div className="mono-id mt-3 text-ink-muted">
                  Standards: {routed.routing.standards.join(" · ")}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
