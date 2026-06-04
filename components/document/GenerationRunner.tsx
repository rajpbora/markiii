"use client";

import { useEffect, useRef, useState } from "react";
import type { DocumentContent, GeneratedDocId } from "@/lib/schemas/document";
import { GENERATED_DOC_ORDER } from "@/lib/schemas/document";
import { DocumentPreview } from "./DocumentPreview";

// Client island for the M4 workspace. Drives the URS → IQ → OQ → PQ sequence: for each
// doc not already generated, POST /api/generate-document and wait before starting the
// next (the endpoint also enforces the prerequisite gate server-side). Cached docs show
// instantly; the rest stream in. Read-only — Approve & Sign and editing are M6.

const DOC_NAMES: Record<GeneratedDocId, string> = {
  urs: "User Requirement Specification",
  iq: "Installation Qualification",
  oq: "Operational Qualification",
  pq: "Performance Qualification",
  rtm: "Requirements Traceability Matrix",
  vsr: "Validation Summary Report",
};

type Phase = "pending" | "generating" | "done" | "error";

interface DocState {
  docId: GeneratedDocId;
  phase: Phase;
  content: DocumentContent | null;
  source: "live" | "fixture" | null;
  error: string | null;
}

export interface InitialDoc {
  docId: GeneratedDocId;
  content: DocumentContent;
  source: "live" | "fixture" | null;
}

export function GenerationRunner({
  runId,
  initial,
}: {
  runId: string;
  initial: InitialDoc[];
}) {
  const initialMap = new Map(initial.map((d) => [d.docId, d]));
  const [docs, setDocs] = useState<DocState[]>(() =>
    GENERATED_DOC_ORDER.map((docId) => {
      const have = initialMap.get(docId);
      return {
        docId,
        phase: have ? "done" : "pending",
        content: have?.content ?? null,
        source: have?.source ?? null,
        error: null,
      };
    }),
  );
  const [selected, setSelected] = useState<GeneratedDocId>("urs");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    let cancelled = false;
    const patch = (docId: GeneratedDocId, next: Partial<DocState>) =>
      setDocs((prev) => prev.map((d) => (d.docId === docId ? { ...d, ...next } : d)));

    (async () => {
      let firstGenerated: GeneratedDocId | null = null;
      for (const docId of GENERATED_DOC_ORDER) {
        if (cancelled) return;
        if (initialMap.has(docId)) continue; // already generated

        patch(docId, { phase: "generating" });
        try {
          const res = await fetch("/api/generate-document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ runId, docId }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? `Failed to generate ${docId}`);
          if (cancelled) return;
          patch(docId, { phase: "done", content: data.content, source: data.source });
          if (!firstGenerated) {
            firstGenerated = docId;
            setSelected(docId); // jump to the first freshly generated doc
          }
        } catch (e) {
          if (cancelled) return;
          patch(docId, { phase: "error", error: (e as Error).message });
          break; // a failed prerequisite blocks the rest
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  const active = docs.find((d) => d.docId === selected)!;

  return (
    <div className="flex flex-col gap-5">
      {/* Document tabs with per-doc generation status */}
      <div className="flex flex-wrap gap-2">
        {docs.map((d, i) => (
          <button
            key={d.docId}
            onClick={() => setSelected(d.docId)}
            className={`flex items-center gap-2 rounded-sm border px-3 py-1.5 text-left transition ${
              d.docId === selected
                ? "border-primary bg-primary-tint"
                : "border-hairline bg-surface hover:border-line-strong"
            }`}
          >
            <span className="font-mono text-[11px] text-ink-muted">{i + 1}</span>
            <span className="ui-label text-ink">{d.docId.toUpperCase()}</span>
            <PhaseDot phase={d.phase} source={d.source} />
          </button>
        ))}
      </div>

      <div className="rounded-md border border-hairline bg-paper p-6 shadow-doc">
        <div className="border-b border-hairline pb-3">
          <span className="ui-micro text-ink-muted">{active.docId.toUpperCase()}</span>
          <h2 className="ui-h2 text-ink">{DOC_NAMES[active.docId]}</h2>
        </div>
        <div className="pt-4">
          {active.phase === "done" && active.content ? (
            <DocumentPreview content={active.content} />
          ) : active.phase === "generating" ? (
            <Placeholder text="Drafting from the locked spec…" />
          ) : active.phase === "error" ? (
            <p className="ui-body text-return-fg">{active.error}</p>
          ) : (
            <Placeholder text="Waiting for the prerequisite document…" />
          )}
        </div>
      </div>
    </div>
  );
}

function PhaseDot({ phase, source }: { phase: Phase; source: "live" | "fixture" | null }) {
  if (phase === "generating")
    return <span className="h-2 w-2 animate-pulse rounded-full bg-prog-fg" aria-label="generating" />;
  if (phase === "done")
    return (
      <span className="ui-micro text-signed-fg" title={source ?? undefined}>
        ✓{source === "fixture" ? " cached" : ""}
      </span>
    );
  if (phase === "error") return <span className="ui-micro text-return-fg">!</span>;
  return <span className="h-2 w-2 rounded-full bg-locked-fg/40" aria-label="pending" />;
}

function Placeholder({ text }: { text: string }) {
  return (
    <div className="flex h-40 items-center justify-center">
      <p className="ui-body text-ink-muted">{text}</p>
    </div>
  );
}
