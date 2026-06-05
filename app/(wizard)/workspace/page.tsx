import { redirect } from "next/navigation";
import {
  WorkspaceClient,
  type InitialDoc,
} from "@/components/workspace/WorkspaceClient";
import { getRun, getSpec, getDocuments, getAuditLog } from "@/lib/db/queries";
import { isGeneratedDocId } from "@/lib/schemas/document";
import type { AuditItem } from "@/components/activity/AuditFeed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Wizard step 4 — the document workspace (M6 form-view editor + sign-off). Reachable only
// after the spec is locked. Server component: rehydrate the run + workflow state, the docs
// already generated, and the audit trail, then hand off to <WorkspaceClient> which drives
// generation, the form-view editor, and the Approve & Sign → unlock gate.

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
    .map((d) => ({
      docId: d.docId,
      content: d.content,
      fieldEditability: d.fieldEditability,
      source: d.source,
    }));

  const auditRows = await getAuditLog(runId);
  const initialAudit: AuditItem[] = auditRows.map((r) => ({
    id: r.id,
    actor: r.actor,
    action: r.action,
    target: r.target,
    detail: r.detail,
    ts: r.createdAt,
  }));

  const equipmentLabel =
    run.equipment_label ?? run.routing.activityLabel ?? "the equipment";

  return (
    <WorkspaceClient
      runId={runId}
      equipmentLabel={equipmentLabel}
      documents={run.routing.documents}
      additionalRequired={run.routing.additionalRequired}
      initialState={run.workflow_state}
      initialDocs={initial}
      initialAudit={initialAudit}
    />
  );
}
