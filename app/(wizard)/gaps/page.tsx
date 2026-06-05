import { redirect } from "next/navigation";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import { GapForm } from "@/components/gaps/GapForm";
import { getRun, getSpec, getGaps } from "@/lib/db/queries";
import { prefillFromSpec } from "@/lib/schemas/gaps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wizard step 3 — gap elicitation. Reachable only AFTER the spec is locked: the
// inputs collected here are derived from (and seeded by) the locked spec. Server
// component: rehydrate the run + locked spec, seed prefill from the spec, overlay
// any saved draft, then hand off to the <GapForm> client island.

export default async function GapsPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect("/");

  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) redirect("/");

  const specRow = await getSpec(runId);
  // Enforce ordering: gaps live downstream of the locked spec (golden rule #2).
  if (!specRow || specRow.status !== "locked") redirect(`/verify?run=${runId}`);

  const { answers: seeded, prefilled } = prefillFromSpec(specRow.spec, specRow.field_status);
  const saved = await getGaps(runId);

  // A saved answer overrides the spec seed; prefilled keys still flag their origin.
  const initial = {
    answers: { ...seeded, ...(saved?.answers ?? {}) },
    na: saved?.na ?? {},
    prefilled: Array.from(prefilled),
  };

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
        <WorkflowRail documents={run.routing.documents} additionalRequired={run.routing.additionalRequired} state={run.workflow_state} />

        <main className="flex-1 overflow-auto px-6 py-10">
          <div className="mx-auto max-w-[820px]">
            <span className="ui-micro text-ink-muted">Step 3 — gap elicitation</span>
            <h1 className="ui-title mt-1 text-ink">Fill the gaps the brochure can&apos;t</h1>
            <p className="ui-body mt-2 text-ink-secondary">
              The qualification documents need site- and product-specific data no datasheet
              carries: your actual utilities, the product-contact material, the PQ recipe and
              acceptance criteria, the facility environment, and SOP references. Provide what you
              can — the rest carries a gap marker into the documents.
            </p>

            <GapForm runId={runId} initial={initial} />
          </div>
        </main>
      </div>
    </div>
  );
}
