import type { AuditItem } from "@/components/activity/AuditFeed";
import type { InitialDoc } from "@/components/workspace/WorkspaceClient";
import { getCurrentUser } from "@/lib/auth/currentUser";
import {
  getAwaitingMySignature,
  getAuditLog,
  getDocuments,
  getMyEquipment,
  getOrgUsers,
  getRun,
  getSpec,
  getGaps,
  getQualificationProfile,
} from "@/lib/db/queries";
import { getServerClient } from "@/lib/db/supabase";
import type { RoutingResult } from "@/lib/agents/router";
import { isGeneratedDocId } from "@/lib/schemas/document";
import type { WorkflowState } from "@/lib/workflow/stateMachine";
import { prefillFromSpec } from "@/lib/schemas/gaps";
import type { V2WorkspaceProps } from "./workspace";
import type {
  V2CompletedBinder,
  V2EquipmentProject,
  V2OrgUser,
  V2QueueRow,
  V2WorkflowRow,
} from "../types";
import {
  awaitingToQueueRows,
  toCompletedBinder,
  toEquipmentProject,
  toWorkflowRow,
} from "./mappers";

interface RunSummary {
  id: string;
  equipment_label: string | null;
  workflow_state: WorkflowState | null;
  routing: RoutingResult | null;
  created_at: string;
  created_by: string | null;
  binder_path: string | null;
  equipment_id: string | null;
}

async function getRunSummaries(runIds: string[]): Promise<Map<string, RunSummary>> {
  const out = new Map<string, RunSummary>();
  if (runIds.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("runs")
    .select(
      "id, equipment_label, workflow_state, routing, created_at, created_by, binder_path, equipment_id",
    )
    .in("id", runIds);
  if (error) throw new Error(`getRunSummaries: ${error.message}`);
  for (const row of (data ?? []) as RunSummary[]) {
    out.set(row.id, row);
  }
  return out;
}

async function getProfileNames(userIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const ids = [...new Set(userIds.filter(Boolean))] as string[];
  if (ids.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("profiles")
    .select("id, full_name")
    .in("id", ids);
  if (error) throw new Error(`getProfileNames: ${error.message}`);
  for (const row of (data ?? []) as { id: string; full_name: string }[]) {
    out.set(row.id, row.full_name || "Team member");
  }
  return out;
}

async function getProfileNameRoles(
  userIds: string[],
): Promise<Map<string, { name: string; role: string }>> {
  const out = new Map<string, { name: string; role: string }>();
  const ids = [...new Set(userIds.filter(Boolean))] as string[];
  if (ids.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("profiles")
    .select("id, full_name, role")
    .in("id", ids);
  if (error) throw new Error(`getProfileNameRoles: ${error.message}`);
  for (const row of (data ?? []) as { id: string; full_name: string; role: string }[]) {
    out.set(row.id, { name: row.full_name || "Team member", role: row.role || "Member" });
  }
  return out;
}

interface SpecSummary {
  locked: boolean;
  manufacturer?: string;
  model?: string;
}

/**
 * Per-run spec summary: lock status (for the status badge) + the SME-extracted
 * manufacturer/model (for the hub display). Read regardless of draft/locked so a run
 * still in spec verification surfaces its identity too.
 */
async function specSummaryForRuns(runIds: string[]): Promise<Map<string, SpecSummary>> {
  const out = new Map<string, SpecSummary>();
  if (runIds.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("equipment_specs")
    .select("run_id, status, spec")
    .in("run_id", runIds);
  if (error) throw new Error(`specSummaryForRuns: ${error.message}`);
  for (const row of (data ?? []) as {
    run_id: string;
    status: string;
    spec: Record<string, unknown> | null;
  }[]) {
    const spec = row.spec ?? {};
    out.set(row.run_id, {
      locked: row.status === "locked",
      manufacturer: typeof spec.manufacturer === "string" ? spec.manufacturer : undefined,
      model: typeof spec.model === "string" ? spec.model : undefined,
    });
  }
  return out;
}

/** Per-run canonical equipment type from the QualificationProfile (drives the hub type). */
async function profileTypesForRuns(runIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (runIds.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("qualification_profiles")
    .select("run_id, equipment_type")
    .in("run_id", runIds);
  if (error) throw new Error(`profileTypesForRuns: ${error.message}`);
  for (const row of (data ?? []) as { run_id: string; equipment_type: string | null }[]) {
    if (row.equipment_type) out.set(row.run_id, row.equipment_type);
  }
  return out;
}

/**
 * Most-recent activity timestamp per run, from the audit log (every edit/sign/state
 * change appends a row). This is the live "last updated" signal — `runs` has no
 * `updated_at` column. Rows come newest-first, so the first seen per run wins.
 */
async function lastActivityForRuns(runIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (runIds.length === 0) return out;
  const db = getServerClient();
  const { data, error } = await db
    .from("audit_log")
    .select("run_id, created_at")
    .in("run_id", runIds)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`lastActivityForRuns: ${error.message}`);
  for (const row of (data ?? []) as { run_id: string | null; created_at: string }[]) {
    if (row.run_id && !out.has(row.run_id)) out.set(row.run_id, row.created_at);
  }
  return out;
}

/** Hub equipment cards — mirrors GET /api/equipment + run/workflow join. */
export async function loadEquipmentProjects(userId: string): Promise<V2EquipmentProject[]> {
  const equipment = await getMyEquipment(userId);
  const runIds = equipment.map((e) => e.run_id).filter(Boolean) as string[];
  const [runs, specSummary, profileTypes, lastActivity] = await Promise.all([
    getRunSummaries(runIds),
    specSummaryForRuns(runIds),
    profileTypesForRuns(runIds),
    lastActivityForRuns(runIds),
  ]);

  const creatorIds = runIds
    .map((id) => runs.get(id)?.created_by)
    .filter(Boolean) as string[];
  const owners = await getProfileNames(creatorIds);

  return equipment.map((eq) => {
    const run = eq.run_id ? runs.get(eq.run_id) : undefined;
    const summary = eq.run_id ? specSummary.get(eq.run_id) : undefined;
    const ownerId = run?.created_by ?? userId;
    const startedAt = run?.created_at ?? eq.created_at;
    return toEquipmentProject({
      equipmentId: eq.id,
      label: eq.label,
      runId: eq.run_id,
      startedAt,
      updatedAt: (eq.run_id ? lastActivity.get(eq.run_id) : undefined) ?? startedAt,
      workflow: run?.workflow_state ?? null,
      routing: run?.routing ?? null,
      specLocked: !!summary?.locked,
      ownerName: owners.get(ownerId) ?? "Team member",
      equipmentType: eq.run_id ? profileTypes.get(eq.run_id) : undefined,
      specManufacturer: summary?.manufacturer,
      specModel: summary?.model,
    });
  });
}

export async function loadWorkflowRows(userId: string): Promise<V2WorkflowRow[]> {
  const equipment = await getMyEquipment(userId);
  const runIds = equipment.map((e) => e.run_id).filter(Boolean) as string[];
  const [runs, specSummary, profileTypes, lastActivity] = await Promise.all([
    getRunSummaries(runIds),
    specSummaryForRuns(runIds),
    profileTypesForRuns(runIds),
    lastActivityForRuns(runIds),
  ]);
  const creatorIds = runIds
    .map((id) => runs.get(id)?.created_by)
    .filter(Boolean) as string[];
  const owners = await getProfileNames(creatorIds);

  return equipment
    .filter((eq) => eq.run_id)
    .map((eq) => {
      const run = runs.get(eq.run_id!)!;
      const summary = specSummary.get(eq.run_id!);
      const project = toEquipmentProject({
        equipmentId: eq.id,
        label: eq.label,
        runId: eq.run_id,
        startedAt: run.created_at,
        updatedAt: lastActivity.get(eq.run_id!) ?? run.created_at,
        workflow: run.workflow_state,
        routing: run.routing,
        specLocked: !!summary?.locked,
        ownerName: owners.get(run.created_by ?? userId) ?? "Team member",
        equipmentType: profileTypes.get(eq.run_id!),
        specManufacturer: summary?.manufacturer,
        specModel: summary?.model,
      });
      return toWorkflowRow(project, run.workflow_state, !!summary?.locked);
    });
}

export async function loadQueueRows(userId: string): Promise<V2QueueRow[]> {
  const awaiting = await getAwaitingMySignature(userId);
  const assignerIds = awaiting.map((a) => a.assigned_by).filter(Boolean) as string[];
  const assigners = await getProfileNames(assignerIds);
  return awaitingToQueueRows(awaiting, assigners);
}

export async function loadTeamMembers(): Promise<V2OrgUser[]> {
  const users = await getOrgUsers();
  return users.map((u) => ({
    id: u.id,
    full_name: u.full_name,
    role: u.role,
  }));
}

export async function loadCompletedBinders(): Promise<V2CompletedBinder[]> {
  const db = getServerClient();
  const { data, error } = await db
    .from("runs")
    .select(
      "id, equipment_label, binder_path, workflow_state, created_at, created_by, equipment(label)",
    )
    .not("binder_path", "is", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`loadCompletedBinders: ${error.message}`);

  const rows = (data ?? []) as Record<string, unknown>[];
  const ownerIds = rows.map((r) => r.created_by as string | null).filter(Boolean) as string[];
  const owners = await getProfileNameRoles(ownerIds);

  return rows.map((row) => {
    const equipment = row.equipment as { label?: string } | null;
    const label =
      equipment?.label ?? (row.equipment_label as string | null) ?? "Equipment";
    const owner = owners.get(row.created_by as string);
    return toCompletedBinder({
      runId: row.id as string,
      equipmentLabel: label,
      binderPath: row.binder_path as string,
      workflow: (row.workflow_state as WorkflowState | null) ?? null,
      completedAt: row.created_at as string,
      exportedBy: owner?.name ?? "QualForge",
      exportedRole: owner?.role ?? "Export",
    });
  });
}

/** Workspace bootstrap — same data contract as app/(wizard)/workspace/page.tsx. */
export async function loadWorkspaceProps(runId: string): Promise<V2WorkspaceProps | null> {
  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) return null;

  const specRow = await getSpec(runId);
  if (!specRow || specRow.status !== "locked") return null;

  const generated = await getDocuments(runId);
  const initialDocs: InitialDoc[] = generated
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

  return {
    runId,
    equipmentLabel,
    documents: run.routing.documents,
    additionalRequired: run.routing.additionalRequired,
    initialState: run.workflow_state,
    initialDocs,
    initialAudit,
  };
}

export async function loadVerifyPageData(runId: string) {
  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) return null;

  const specRow = await getSpec(runId);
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

  return {
    runId,
    activityLabel: run.routing.activityLabel,
    equipmentLabel: run.equipment_label ?? run.routing.activityLabel,
    initial,
  };
}

export async function loadGapsPageData(runId: string) {
  const run = await getRun(runId);
  if (!run || !run.routing || !run.workflow_state) return null;

  const specRow = await getSpec(runId);
  if (!specRow || specRow.status !== "locked") return null;

  const { answers: seeded, prefilled } = prefillFromSpec(
    specRow.spec,
    specRow.field_status,
  );
  const saved = await getGaps(runId);

  return {
    runId,
    activityLabel: run.routing.activityLabel,
    equipmentLabel: run.equipment_label ?? run.routing.activityLabel,
    initial: {
      answers: { ...seeded, ...(saved?.answers ?? {}) },
      na: saved?.na ?? {},
      prefilled: Array.from(prefilled),
    },
  };
}

export async function loadCurrentUser() {
  return getCurrentUser();
}
