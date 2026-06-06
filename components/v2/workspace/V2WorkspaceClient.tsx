"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Download, Lock } from "lucide-react";
import type { RoutedDocument, RequiredDoc } from "@/lib/agents/router";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import type { DocumentContent, GeneratedDocId } from "@/lib/schemas/document";
import { GENERATED_DOC_ORDER } from "@/lib/schemas/document";
import type { FieldEditabilityMap } from "@/lib/schemas/fieldEditability";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import { ApproverPicker } from "@/components/workspace/ApproverPicker";
import { FormViewEditor } from "@/components/document/FormViewEditor";
import { SignatureModal } from "@/components/document/SignatureModal";
import { AuditFeed, type AuditItem } from "@/components/activity/AuditFeed";
import type { InitialDoc } from "@/components/workspace/WorkspaceClient";
import { roleFor, DEFAULT_SIGNER_NAME } from "@/lib/workflow/signing";
import type { ComplianceReview } from "@/lib/schemas/compliance";
import { V2TopBar } from "@/components/v2/shell/V2TopBar";
import { V2UserMenu } from "@/components/v2/shell/V2UserMenu";
import { V2ProgressSegments } from "@/components/v2/shell/V2ProgressSegments";
import { exportDocumentUrl, triggerDownload } from "@/lib/v2/adapters/api";
import { cn } from "@/lib/utils";
import { documentLayoutClass } from "@/lib/document/layout";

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

/** v2 chrome over the same /api orchestration as WorkspaceClient. */
export function V2WorkspaceClient({
  runId,
  equipmentLabel,
  documents,
  additionalRequired,
  initialState,
  initialDocs,
  initialAudit,
}: {
  runId: string;
  equipmentLabel: string;
  documents: RoutedDocument[];
  additionalRequired?: RequiredDoc[];
  initialState: WorkflowState;
  initialDocs: InitialDoc[];
  initialAudit: AuditItem[];
}) {
  const initialMap = useMemo(
    () => new Map(initialDocs.map((d) => [d.docId, d])),
    [initialDocs],
  );
  const docById = useMemo(() => new Map(documents.map((d) => [d.id, d])), [documents]);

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
  const mainPaneRef = useRef<HTMLElement>(null);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const polling = useRef(false);

  useEffect(() => {
    mainPaneRef.current?.scrollTo({ top: 0, left: 0 });
  }, [selected]);

  useEffect(() => {
    if (GENERATED_DOC_ORDER.every((id) => initialMap.has(id))) return;
    if (polling.current) return;
    polling.current = true;
    let stopped = false;

    const stop = () => {
      stopped = true;
      if (pollTimer.current) {
        clearInterval(pollTimer.current);
        pollTimer.current = null;
      }
    };

    const applyState = (data: {
      documents?: InitialDoc[];
      workflowState?: WorkflowState;
      audit?: AuditItem[];
    }) => {
      setDocs((prev) => {
        const next = { ...prev };
        const present = new Set<string>();
        for (const d of data.documents ?? []) {
          present.add(d.docId);
          next[d.docId] = {
            phase: "done",
            content: d.content,
            fieldEditability: d.fieldEditability ?? [],
            source: d.source ?? null,
            error: null,
          };
        }
        for (const id of GENERATED_DOC_ORDER) {
          if (!present.has(id)) {
            next[id] = { ...next[id], phase: "generating", error: null };
            break;
          }
        }
        return next;
      });
      if (data.workflowState) setWorkflow(data.workflowState);
      if (data.audit) setAudit(data.audit);
    };

    let orchestrating = false;

    const poll = async () => {
      try {
        const res = await fetch(`/api/run-state?runId=${encodeURIComponent(runId)}`);
        const data = await res.json();
        if (stopped || !res.ok) return;
        applyState(data);
        if (data.complete) {
          stop();
        } else if (!orchestrating) {
          // Resume if a prior /api/generate-run died (timeout/network) mid-set.
          void orchestrate();
        }
      } catch {
        /* keep polling */
      }
    };

    const orchestrate = async () => {
      if (orchestrating || stopped) return;
      orchestrating = true;
      try {
        const res = await fetch("/api/generate-run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ runId }),
        });
        const data = await res.json();
        if (stopped) return;
        if (data?.error?.docId) {
          setDocs((prev) => ({
            ...prev,
            [data.error.docId]: {
              ...prev[data.error.docId],
              phase: "error",
              error: data.error.message,
            },
          }));
          stop();
        } else if (res.ok && !data.complete) {
          await orchestrate();
        }
      } catch {
        /* poll will re-invoke orchestrate while generation remains incomplete */
      } finally {
        orchestrating = false;
        if (!stopped) await poll();
      }
    };

    void poll();
    pollTimer.current = setInterval(poll, 2000);
    void orchestrate();

    return () => {
      stop();
      polling.current = false;
    };
  }, [runId, initialMap]);

  function onEditChange(path: string, value: string) {
    setEdits((prev) => ({ ...prev, [selected]: { ...prev[selected], [path]: value } }));
  }

  async function onEditCommit(path: string, label: string) {
    const docId = selected;
    const signer = { userId: "me", name: DEFAULT_SIGNER_NAME, role: roleFor(docId) };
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
    if (editedDocs.current.has(docId)) return;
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
      /* non-fatal */
    }
    void path;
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

  function onExportAll() {
    triggerDownload(exportDocumentUrl({ runId, all: true }));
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

  function onExport(docId: GeneratedDocId) {
    triggerDownload(exportDocumentUrl({ runId, docId }));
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
        body: JSON.stringify({ runId, docId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Sign failed");
      setWorkflow(data.state as WorkflowState);
      const activated = (data.activated ?? []) as string[];
      const ts = (data.signedAt as string) ?? new Date().toISOString();
      setAudit((prev) => [
        {
          id: rid(),
          actor: `${signer.name} — ${signer.role}`,
          action: "sign_document",
          target: docId,
          detail: { activated },
          ts,
          fresh: true,
        },
        ...prev,
      ]);
      setModalDocId(null);
      if (data.fullySigned) {
        if (activated.length > 0) {
          const next = activated[0] as GeneratedDocId;
          setSelected(next);
          setUnlockingId(next);
          window.setTimeout(() => setUnlockingId(null), 700);
        }
      } else {
        const remaining = (data.remainingApprovers as number) ?? 0;
        setNotice(
          `Signature recorded — waiting on ${remaining} more approver${remaining === 1 ? "" : "s"} before this step advances.`,
        );
      }
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setSigning(false);
    }
  }

  const core = documents.filter((d) => !d.isDeferred);
  const signedCount = core.filter((d) => workflow.docs[d.id]?.status === "Signed").length;
  const sel = docs[selected];
  const selStatus = workflow.docs[selected]?.status ?? "Locked";
  const selDoc = docById.get(selected);
  const selTitle =
    (sel?.content && "title" in sel.content ? sel.content.title : undefined) ??
    selDoc?.name ??
    selected.toUpperCase();
  const selApprovers = workflow.docs[selected]?.requiredApprovers ?? [];
  const needsApprovers =
    selStatus !== "Locked" &&
    selStatus !== "Signed" &&
    sel?.phase === "done" &&
    !!sel.content &&
    selApprovers.length === 0;
  const docLayoutClass = documentLayoutClass(sel?.content);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg-app">
      <V2TopBar
        equipmentContext={
          <>
            Qualifying <span className="font-semibold text-ink">{equipmentLabel}</span>
          </>
        }
        right={
          <>
            <div className="flex items-center gap-2.5">
              <span className="mono-id text-ink-secondary">{signedCount} of 6 signed</span>
              <V2ProgressSegments signed={signedCount} />
            </div>
            <button
              type="button"
              onClick={onExportAll}
              className="inline-flex h-[32px] items-center gap-1.5 rounded-sm border border-line-strong bg-paper px-3 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-bg-app hover:text-ink"
            >
              <Download className="size-3.5" strokeWidth={1.9} aria-hidden />
              Export all
            </button>
            <V2UserMenu />
          </>
        }
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <WorkflowRail
          documents={documents}
          additionalRequired={additionalRequired}
          state={workflow}
          selected={selected}
          unlockingId={unlockingId}
          onSelect={(id) => setSelected(id as GeneratedDocId)}
        />

        <main
          id="main"
          ref={mainPaneRef}
          className="flex min-h-0 flex-1 justify-center overflow-auto px-7 py-9"
        >
          <div
            className={cn("w-full", docLayoutClass)}
          >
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
              <DraftingSkeleton layoutClass={docLayoutClass} />
            ) : needsApprovers ? (
              <ApproverGatePlaceholder docTitle={selTitle} />
            ) : (
              <FormViewEditor
                docId={selected}
                title={selTitle}
                equipmentLabel={equipmentLabel}
                status={selStatus}
                content={sel.content}
                fieldEditability={sel.fieldEditability}
                role={roleFor(selected)}
                signatures={workflow.docs[selected]?.signatures ?? []}
                requiredApprovers={workflow.docs[selected]?.requiredApprovers ?? []}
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

        <aside className="hidden w-[var(--audit-w)] shrink-0 min-h-0 overflow-y-auto border-l border-hairline bg-surface px-4 py-5 lg:block">
          <div className="ui-micro text-ink-muted">Activity</div>
          <div className="mt-3">
            <AuditFeed items={audit} />
          </div>
          <div className="mt-5 border-t border-hairline pt-4">
            <Link
              href="/team"
              className="inline-block text-[12px] font-semibold text-primary hover:text-primary-hover"
            >
              View team roster →
            </Link>
          </div>
        </aside>
      </div>

      {needsApprovers && (
        <ApproverPicker
          key={selected}
          runId={runId}
          docId={selected}
          docName={selTitle}
          onAssigned={(state) => {
            setWorkflow(state as WorkflowState);
            setNotice(null);
          }}
        />
      )}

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

function ApproverGatePlaceholder({ docTitle }: { docTitle: string }) {
  return (
    <div className="qf-fade-in mx-auto mt-10 max-w-[640px] rounded-md border border-hairline bg-surface p-10 text-center shadow-card">
      <h2 className="ui-h2 text-ink">Assign reviewers to open {docTitle}</h2>
      <p className="mt-2 text-[13.5px] text-ink-secondary">
        Choose who must sign this document before you can review and edit it.
      </p>
    </div>
  );
}

function DraftingSkeleton({ layoutClass }: { layoutClass: string }) {
  return (
    <div
      className={cn(
        "qf-fade-in w-full rounded-xs border border-hairline bg-paper p-10 shadow-doc",
        layoutClass,
      )}
    >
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
