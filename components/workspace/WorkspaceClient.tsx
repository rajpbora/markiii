"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Download } from "lucide-react";
import type { RoutedDocument } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import type { DocumentContent, GeneratedDocId } from "@/lib/schemas/document";
import { GENERATED_DOC_ORDER } from "@/lib/schemas/document";
import type { FieldEditabilityMap } from "@/lib/schemas/fieldEditability";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import { FormViewEditor } from "@/components/document/FormViewEditor";
import { SignatureModal } from "@/components/document/SignatureModal";
import { AuditFeed, type AuditItem } from "@/components/activity/AuditFeed";
import { roleFor, DEFAULT_SIGNER_NAME } from "@/lib/workflow/signing";
import type { ComplianceReview } from "@/lib/schemas/compliance";

// The M6 workspace — the demo centerpiece. Three panes (rail · form-view canvas · audit
// feed) over a single client orchestrator that:
//   • drives URS→IQ→OQ→PQ→RTM→VSR generation in dependency order (the server endpoint
//     also enforces the prerequisite gate),
//   • opens the active document in the form-view editor with its field-editability map,
//   • runs the Approve & Sign GATE → /api/sign-document → flips it Signed and ACTIVATES
//     the next with the unlock motion (the DocuSign mechanic),
//   • logs every edit + signature to the live audit feed.
// Only the signature is gated — fields may be blank/dummy (CLAUDE.md golden rule #10).

export interface InitialDoc {
  docId: GeneratedDocId;
  content: DocumentContent;
  fieldEditability: FieldEditabilityMap;
  source: "live" | "fixture" | null;
}

type Phase = "pending" | "generating" | "done" | "error";

interface DocState {
  phase: Phase;
  content: DocumentContent | null;
  fieldEditability: FieldEditabilityMap;
  source: "live" | "fixture" | null;
  error: string | null;
}

function rid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `c-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  }
}

export function WorkspaceClient({
  runId,
  equipmentLabel,
  documents,
  initialState,
  initialDocs,
  initialAudit,
}: {
  runId: string;
  equipmentLabel: string;
  documents: RoutedDocument[];
  initialState: WorkflowState;
  initialDocs: InitialDoc[];
  initialAudit: AuditItem[];
}) {
  const initialMap = new Map(initialDocs.map((d) => [d.docId, d]));
  const docById = new Map(documents.map((d) => [d.id, d]));

  const [workflow, setWorkflow] = useState<WorkflowState>(initialState);
  const [docs, setDocs] = useState<Record<string, DocState>>(() => {
    const out: Record<string, DocState> = {};
    for (const id of GENERATED_DOC_ORDER) {
      const have = initialMap.get(id);
      out[id] = {
        phase: have ? "done" : "pending",
        content: have?.content ?? null,
        fieldEditability: have?.fieldEditability ?? [],
        source: have?.source ?? null,
        error: null,
      };
    }
    return out;
  });
  const [selected, setSelected] = useState<GeneratedDocId>("urs");
  const [edits, setEdits] = useState<Record<string, Record<string, string>>>({});
  const [audit, setAudit] = useState<AuditItem[]>(initialAudit);
  const [modalDocId, setModalDocId] = useState<GeneratedDocId | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Record<string, ComplianceReview>>({});
  const [reviewLoading, setReviewLoading] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<Record<string, string>>({});
  const editedDocs = useRef<Set<string>>(new Set());
  const started = useRef(false);

  // Background generation: fill any not-yet-generated doc in dependency order.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;
    const patch = (id: GeneratedDocId, next: Partial<DocState>) =>
      setDocs((prev) => ({ ...prev, [id]: { ...prev[id], ...next } }));

    (async () => {
      for (const id of GENERATED_DOC_ORDER) {
        if (cancelled) return;
        if (initialMap.has(id)) continue;
        patch(id, { phase: "generating" });
        try {
          const res = await fetch("/api/generate-document", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ runId, docId: id }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? `Failed to generate ${id}`);
          if (cancelled) return;
          patch(id, {
            phase: "done",
            content: data.content,
            fieldEditability: data.fieldEditability ?? [],
            source: data.source,
          });
        } catch (e) {
          if (cancelled) return;
          patch(id, { phase: "error", error: (e as Error).message });
          break; // a failed prerequisite blocks the rest
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  // ── handlers ───────────────────────────────────────────────────────────────────
  function onEditChange(path: string, value: string) {
    setEdits((prev) => ({ ...prev, [selected]: { ...prev[selected], [path]: value } }));
  }

  async function onEditCommit(path: string, label: string) {
    const docId = selected;
    const signer = { name: DEFAULT_SIGNER_NAME, role: roleFor(docId) };
    setAudit((prev) => [
      {
        id: rid(),
        actor: `${signer.name} — ${signer.role}`,
        action: "edit_field",
        target: docId,
        detail: { field: label },
        ts: new Date().toISOString(),
        fresh: true,
      },
      ...prev,
    ]);
    if (editedDocs.current.has(docId)) return; // status bump only needs to happen once
    editedDocs.current.add(docId);
    try {
      const res = await fetch("/api/log-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, docId, field: label, signer }),
      });
      const data = await res.json();
      if (res.ok && data.state) setWorkflow(data.state);
    } catch {
      /* edits never gate progress — a logging failure is non-fatal for the demo */
    }
  }

  async function runReview() {
    const docId = selected;
    if (reviews[docId] || reviewLoading) return;
    setReviewLoading(docId);
    setReviewError((prev) => ({ ...prev, [docId]: "" }));
    try {
      const res = await fetch("/api/review-compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, docId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Review failed");
      const review = data.review as ComplianceReview;
      setReviews((prev) => ({ ...prev, [docId]: review }));
      setAudit((prev) => [
        {
          id: rid(),
          actor: "agent",
          action: "review_compliance",
          target: docId,
          detail: { summary: review.summary },
          ts: new Date().toISOString(),
          fresh: true,
        },
        ...prev,
      ]);
    } catch (e) {
      setReviewError((prev) => ({ ...prev, [docId]: (e as Error).message }));
    } finally {
      setReviewLoading(null);
    }
  }

  function triggerDownload(href: string) {
    const a = document.createElement("a");
    a.href = href;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function onExport(docId: GeneratedDocId) {
    triggerDownload(`/api/export?runId=${encodeURIComponent(runId)}&docId=${docId}`);
    setAudit((prev) => [
      {
        id: rid(),
        actor: DEFAULT_SIGNER_NAME,
        action: "export_document",
        target: docId,
        ts: new Date().toISOString(),
        fresh: true,
      },
      ...prev,
    ]);
  }

  function onExportAll() {
    triggerDownload(`/api/export?runId=${encodeURIComponent(runId)}&all=1`);
    setAudit((prev) => [
      {
        id: rid(),
        actor: DEFAULT_SIGNER_NAME,
        action: "export_binder",
        target: null,
        ts: new Date().toISOString(),
        fresh: true,
      },
      ...prev,
    ]);
  }

  async function confirmSign(name: string) {
    const docId = modalDocId;
    if (!docId) return;
    const signer = { name, role: roleFor(docId) };
    setSigning(true);
    setNotice(null);
    try {
      const res = await fetch("/api/sign-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId, docId, signer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Sign failed");
      setWorkflow(data.state as WorkflowState);
      const activated = (data.activated ?? []) as string[];
      const ts = (data.signedAt as string) ?? new Date().toISOString();
      const newItems: AuditItem[] = [
        {
          id: rid(),
          actor: `${signer.name} — ${signer.role}`,
          action: "sign_document",
          target: docId,
          detail: { activated },
          ts,
          fresh: true,
        },
      ];
      setAudit((prev) => [...newItems, ...prev]);
      setModalDocId(null);
      if (activated.length > 0) {
        const next = activated[0] as GeneratedDocId;
        setSelected(next);
        setUnlockingId(next);
        window.setTimeout(() => setUnlockingId(null), 700);
      }
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setSigning(false);
    }
  }

  // ── derived ────────────────────────────────────────────────────────────────────
  const core = documents.filter((d) => !d.isDeferred);
  const signedCount = core.filter((d) => workflow.docs[d.id]?.status === "Signed").length;
  const sel = docs[selected];
  const selStatus = workflow.docs[selected]?.status ?? "Locked";
  const selDoc = docById.get(selected);
  const selTitle =
    (sel?.content && "title" in sel.content ? sel.content.title : undefined) ??
    selDoc?.name ??
    selected.toUpperCase();
  const modalDoc = modalDocId ? docById.get(modalDocId) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-[var(--topbar-h)] shrink-0 items-center gap-4 border-b border-hairline bg-surface px-6">
        <div className="flex items-center gap-2">
          <span aria-hidden className="inline-block size-[22px] rounded-sm bg-primary" />
          <span className="ui-h3 text-ink">QualForge</span>
        </div>
        <span className="border-l border-hairline pl-4 text-[13px] text-ink-secondary">
          Qualifying <span className="font-semibold text-ink">{equipmentLabel}</span>
        </span>
        <div className="ml-auto flex items-center gap-3.5">
          <div className="flex items-center gap-2.5">
            <span className="mono-id text-ink-secondary">{signedCount} of 6 signed</span>
            <span className="flex gap-[3px]" aria-hidden>
              {core.map((d) => {
                const s = workflow.docs[d.id]?.status;
                const cls =
                  s === "Signed"
                    ? "bg-signed-fg"
                    : s === "Locked"
                      ? "bg-hairline"
                      : "bg-primary";
                return <i key={d.id} className={`h-[5px] w-[18px] rounded-full ${cls}`} />;
              })}
            </span>
          </div>
          <button
            type="button"
            onClick={onExportAll}
            className="inline-flex h-[32px] items-center gap-1.5 rounded-sm border border-line-strong bg-paper px-3 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-bg-app hover:text-ink"
          >
            <Download className="size-3.5" strokeWidth={1.9} aria-hidden />
            Export all
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <WorkflowRail
          documents={documents}
          state={workflow}
          selected={selected}
          unlockingId={unlockingId}
          onSelect={(id) => setSelected(id as GeneratedDocId)}
        />

        <main className="flex min-h-0 flex-1 justify-center overflow-auto px-7 py-9">
          <div className="w-full max-w-[760px]">
            {notice && (
              <div className="mb-4 rounded-sm border border-return-fg/30 bg-return-bg/50 px-3 py-2 text-[13px] text-return-fg">
                {notice}
              </div>
            )}

            {selStatus === "Locked" ? (
              <LockedCard doc={selDoc} workflow={workflow} />
            ) : sel?.phase === "error" ? (
              <p className="text-[14px] text-return-fg">{sel.error}</p>
            ) : sel?.phase !== "done" || !sel.content ? (
              <DraftingSkeleton />
            ) : (
              <FormViewEditor
                docId={selected}
                title={selTitle}
                equipmentLabel={equipmentLabel}
                status={selStatus}
                content={sel.content}
                fieldEditability={sel.fieldEditability}
                role={roleFor(selected)}
                signature={workflow.docs[selected]?.signature ?? null}
                edits={edits[selected] ?? {}}
                onEditChange={onEditChange}
                onEditCommit={onEditCommit}
                onSign={() => setModalDocId(selected)}
                signing={signing}
                review={reviews[selected] ?? null}
                reviewLoading={reviewLoading === selected}
                reviewError={reviewError[selected] || null}
                onRunReview={runReview}
                onExport={() => onExport(selected)}
              />
            )}
          </div>
        </main>

        <aside className="hidden w-[var(--audit-w)] shrink-0 overflow-auto border-l border-hairline bg-surface px-4 py-5 lg:block">
          <div className="ui-micro text-ink-muted">Activity</div>
          <div className="mt-3">
            <AuditFeed items={audit} />
          </div>
          <div className="mt-5 border-t border-hairline pt-4">
            <div className="ui-micro text-ink-muted">Sign-off routing</div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E4E8EF] text-[11px] font-semibold text-primary">
                RB
              </span>
              <div className="min-w-0">
                <div className="text-[13px] text-ink">{DEFAULT_SIGNER_NAME}</div>
                <div className="text-[11px] text-ink-muted">Approver · all steps (demo)</div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {modalDocId && (
        <SignatureModal
          docName={modalDocId.toUpperCase()}
          defaultName={DEFAULT_SIGNER_NAME}
          role={roleFor(modalDocId)}
          signing={signing}
          onConfirm={confirmSign}
          onCancel={() => setModalDocId(null)}
        />
      )}
    </div>
  );
}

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
    </div>
  );
}

function DraftingSkeleton() {
  return (
    <div className="qf-fade-in w-full max-w-[760px] rounded-xs border border-hairline bg-paper p-10 shadow-doc">
      <div className="h-5 w-1/3 animate-pulse rounded bg-hairline" />
      <div className="mt-6 flex flex-col gap-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-3.5 animate-pulse rounded bg-hairline"
            style={{ width: `${90 - i * 9}%` }}
          />
        ))}
      </div>
      <p className="mono-id mt-6 text-ink-muted">Drafting from the locked spec…</p>
    </div>
  );
}
