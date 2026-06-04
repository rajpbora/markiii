import { redirect } from "next/navigation";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import {
  GenerationRunner,
  type InitialDoc,
} from "@/components/document/GenerationRunner";
import { getRun, getSpec, getDocuments } from "@/lib/db/queries";
import { isGeneratedDocId } from "@/lib/schemas/document";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wizard step 4 — document workspace (M4 read-only preview). Reachable only after the
// spec is locked. Server component: rehydrate the run + workflow state, load any docs
// already generated, then hand off to <GenerationRunner>, which drives URS→IQ→OQ→PQ in
// dependency order. The form-view editor + Approve & Sign gate are M6.

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect("/");

  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) redirect("/");

  const specRow = await getSpec(runId);
  // Generation lives downstream of the locked spec (golden rule #2).
  if (!specRow || specRow.status !== "locked") redirect(`/verify?run=${runId}`);

  const generated = await getDocuments(runId);
  const initial: InitialDoc[] = generated
    .filter((d) => isGeneratedDocId(d.docId))
    .map((d) => ({ docId: d.docId, content: d.content, source: d.source }));

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-[var(--topbar-h)] shrink-0 items-center justify-between border-b border-hairline bg-surface px-6">
        <div className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-[22px] w-[22px] rounded-sm bg-primary" />
          <span className="ui-h3 text-ink">QualForge</span>
        </div>
        {run.routing.activityLabel && (
          <span className="ui-label text-ink-muted">{run.routing.activityLabel}</span>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        <WorkflowRail documents={run.routing.documents} state={run.workflow_state} />

        <main className="flex-1 overflow-auto px-6 py-10">
          <div className="mx-auto max-w-[980px]">
            <span className="ui-micro text-ink-muted">Step 4 — document workspace</span>
            <h1 className="ui-title mt-1 text-ink">The drafted qualification set</h1>
            <p className="ui-body mt-2 text-ink-secondary">
              Generated in dependency order from the locked spec — URS first, then the IQ, OQ
              and PQ test scripts, each tracing back to the requirements. Citations mark every
              spec-derived value; <span className="font-mono text-prog-fg">[GAP: …]</span> marks
              what still needs SME input. This is a read-only preview; the form-view editor and
              Approve&nbsp;&amp;&nbsp;Sign routing arrive next.
            </p>

            <div className="mt-6">
              <GenerationRunner runId={runId} initial={initial} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
