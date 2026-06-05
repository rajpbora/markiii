import { redirect } from "next/navigation";
import { WorkflowRail } from "@/components/workflow/WorkflowRail";
import { SpecGate } from "@/components/spec/SpecGate";
import { getRun, getSpec, getQualificationProfile } from "@/lib/db/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wizard step 2 — the SME spec-verification gate. Server component: rehydrate the
// run (routing + workflow state) and any existing draft spec, then hand off to the
// <SpecGate> client island for discovery / edit / lock.

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ run?: string }>;
}) {
  const { run: runId } = await searchParams;
  if (!runId) redirect("/");

  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) redirect("/");

  const specRow = await getSpec(runId);
  // Pass the per-equipment profile's spec_fields so a reloaded draft renders the grid
  // for THIS equipment (not the tablet-press defaults).
  const profile = specRow ? await getQualificationProfile(runId) : null;
  const initial = specRow
    ? {
        spec: specRow.spec,
        source_refs: specRow.source_refs,
        disambiguation: specRow.disambiguation,
        brochure_url: specRow.brochure_url,
        field_status: specRow.field_status,
        status: specRow.status,
        locked_by: specRow.locked_by,
        spec_fields: profile?.spec_fields,
      }
    : null;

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
            <span className="ui-micro text-ink-muted">Step 2 — verification gate</span>
            <h1 className="ui-title mt-1 text-ink">Confirm the equipment spec</h1>
            <p className="ui-body mt-2 text-ink-secondary">
              The agent discovered the manufacturer datasheet and extracted these specs.
              You are the SME — confirm, edit, or mark each field unknown, then lock.
              The locked spec is the single source of truth for every qualification
              document; nothing is drafted until you lock.
            </p>

            <SpecGate runId={runId} initial={initial} />
          </div>
        </main>
      </div>
    </div>
  );
}
