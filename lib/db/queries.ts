import { getServerClient } from "./supabase";
import type { RoutingResult } from "../agents/router";
import type { WorkflowState } from "../workflow/stateMachine";
import type {
  SpecPayload,
  SpecFieldStatusMap,
  EquipmentSpec,
} from "../schemas/equipmentSpec";
import type { Signer } from "../workflow/stateMachine";
import type {
  GeneratedDocId,
  DocumentContent,
} from "../schemas/document";
import type { FieldEditabilityMap } from "../schemas/fieldEditability";

// Server-side persistence layer (golden rule: Supabase run-id is the source of
// truth across wizard steps). Centralizes all DB access so routes stay thin and
// the spec-lock gate lives in exactly one place: assertSpecLocked().

export interface RunRow {
  id: string;
  activity_key: string;
  intake_text: string | null;
  equipment_label: string | null;
  routing: RoutingResult | null;
  workflow_state: WorkflowState | null;
}

export interface SpecRow extends Omit<SpecPayload, "field_status"> {
  status: "draft" | "locked";
  field_status: SpecFieldStatusMap | null;
  locked_by: string | null;
  locked_at: string | null;
}

/** Thrown when generation is attempted before the SME has locked the spec. */
export class SpecNotLockedError extends Error {
  constructor(runId: string) {
    super(`Equipment spec for run ${runId} is not locked. Lock the spec at the verification gate before generating any document.`);
    this.name = "SpecNotLockedError";
  }
}

interface CreateRunInput {
  activityKey: string;
  intakeText: string;
  equipmentLabel: string | null;
  routing: RoutingResult;
  workflowState: WorkflowState;
}

/** Insert a qualification run and return its id (carried as ?run=<id> downstream). */
export async function createRun(input: CreateRunInput): Promise<string> {
  const db = getServerClient();
  const { data, error } = await db
    .from("runs")
    .insert({
      activity_key: input.activityKey,
      intake_text: input.intakeText,
      equipment_label: input.equipmentLabel,
      routing: input.routing,
      workflow_state: input.workflowState,
    })
    .select("id")
    .single();
  if (error) throw new Error(`createRun: ${error.message}`);
  return (data as { id: string }).id;
}

/** Persist the workflow state machine after a sign / return / status transition (M6). */
export async function updateWorkflowState(
  runId: string,
  state: WorkflowState,
): Promise<void> {
  const db = getServerClient();
  const { error } = await db
    .from("runs")
    .update({ workflow_state: state })
    .eq("id", runId);
  if (error) throw new Error(`updateWorkflowState: ${error.message}`);
}

export async function getRun(runId: string): Promise<RunRow | null> {
  const db = getServerClient();
  const { data, error } = await db
    .from("runs")
    .select("id, activity_key, intake_text, equipment_label, routing, workflow_state")
    .eq("id", runId)
    .maybeSingle();
  if (error) throw new Error(`getRun: ${error.message}`);
  return (data as RunRow | null) ?? null;
}

function rowToSpec(data: Record<string, unknown> | null): SpecRow | null {
  if (!data) return null;
  return {
    spec: data.spec as EquipmentSpec,
    source_refs: (data.source_refs ?? []) as SpecPayload["source_refs"],
    disambiguation: (data.disambiguation ?? null) as SpecPayload["disambiguation"],
    brochure_url: (data.brochure_url ?? null) as string | null,
    field_status: (data.field_status ?? null) as SpecFieldStatusMap | null,
    status: (data.status as "draft" | "locked") ?? "draft",
    locked_by: (data.locked_by ?? null) as string | null,
    locked_at: (data.locked_at ?? null) as string | null,
  };
}

export async function getSpec(runId: string): Promise<SpecRow | null> {
  const db = getServerClient();
  const { data, error } = await db
    .from("equipment_specs")
    .select("*")
    .eq("run_id", runId)
    .maybeSingle();
  if (error) throw new Error(`getSpec: ${error.message}`);
  return rowToSpec(data as Record<string, unknown> | null);
}

/**
 * Upsert the discovered/extracted spec as a DRAFT. Refuses to overwrite a spec
 * the SME has already locked — once locked, the spec is immutable through this path.
 */
export async function upsertDraftSpec(
  runId: string,
  payload: SpecPayload,
): Promise<void> {
  const existing = await getSpec(runId);
  if (existing?.status === "locked") {
    throw new Error(`upsertDraftSpec: spec for run ${runId} is locked and cannot be re-extracted.`);
  }
  const db = getServerClient();
  const { error } = await db.from("equipment_specs").upsert(
    {
      run_id: runId,
      spec: payload.spec,
      source_refs: payload.source_refs,
      field_status: payload.field_status ?? null,
      disambiguation: payload.disambiguation,
      brochure_url: payload.brochure_url,
      status: "draft",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "run_id" },
  );
  if (error) throw new Error(`upsertDraftSpec: ${error.message}`);
}

/** THE GATE: flip the spec to locked. After this, downstream generation is permitted. */
export async function lockSpec(
  runId: string,
  spec: EquipmentSpec,
  fieldStatus: SpecFieldStatusMap,
  signer: Signer,
): Promise<void> {
  const db = getServerClient();
  const { error } = await db
    .from("equipment_specs")
    .update({
      spec,
      field_status: fieldStatus,
      status: "locked",
      locked_by: `${signer.name} — ${signer.role}`,
      locked_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("run_id", runId);
  if (error) throw new Error(`lockSpec: ${error.message}`);
}

// ── Gap elicitation (M3) ─────────────────────────────────────────────────────────
// Site-specific / operational inputs the brochure can't supply. Gaps are skippable
// and never gate progress; status='submitted' only records that the SME reviewed them.

export interface GapRow {
  answers: Record<string, string>;
  na: Record<string, boolean>;
  status: "draft" | "submitted";
  updated_by: string | null;
}

export async function getGaps(runId: string): Promise<GapRow | null> {
  const db = getServerClient();
  const { data, error } = await db
    .from("gap_inputs")
    .select("answers, na, status, updated_by")
    .eq("run_id", runId)
    .maybeSingle();
  if (error) throw new Error(`getGaps: ${error.message}`);
  if (!data) return null;
  const d = data as Record<string, unknown>;
  return {
    answers: (d.answers ?? {}) as Record<string, string>,
    na: (d.na ?? {}) as Record<string, boolean>,
    status: (d.status as "draft" | "submitted") ?? "draft",
    updated_by: (d.updated_by ?? null) as string | null,
  };
}

interface UpsertGapsInput {
  answers: Record<string, string>;
  na: Record<string, boolean>;
  status: "draft" | "submitted";
  updatedBy: string | null;
}

export async function upsertGaps(runId: string, input: UpsertGapsInput): Promise<void> {
  const db = getServerClient();
  const { error } = await db.from("gap_inputs").upsert(
    {
      run_id: runId,
      answers: input.answers,
      na: input.na,
      status: input.status,
      updated_by: input.updatedBy,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "run_id" },
  );
  if (error) throw new Error(`upsertGaps: ${error.message}`);
}

// ── Generated documents (M4) ─────────────────────────────────────────────────────
// URS → IQ → OQ → PQ, one row per (run, doc). Generation order is enforced by the DAG:
// a document may only be generated once its prerequisites are generated (golden rule #5).

export interface DocumentRow {
  docId: GeneratedDocId;
  template: string | null;
  content: DocumentContent;
  fieldEditability: FieldEditabilityMap;
  source: "live" | "fixture" | null;
  generatedBy: string | null;
  generatedAt: string | null;
}

/** Thrown when a document is generated before its DAG prerequisites exist. */
export class PrereqNotGeneratedError extends Error {
  constructor(docId: string, missing: string[]) {
    super(
      `Cannot generate "${docId}": prerequisite document(s) not yet generated — ${missing.join(", ")}. Generate them first (dependency order is enforced).`,
    );
    this.name = "PrereqNotGeneratedError";
  }
}

function rowToDocument(data: Record<string, unknown> | null): DocumentRow | null {
  if (!data) return null;
  return {
    docId: data.doc_id as GeneratedDocId,
    template: (data.template ?? null) as string | null,
    content: data.content as DocumentContent,
    fieldEditability: (data.field_editability ?? []) as FieldEditabilityMap,
    source: (data.source ?? null) as "live" | "fixture" | null,
    generatedBy: (data.generated_by ?? null) as string | null,
    generatedAt: (data.generated_at ?? null) as string | null,
  };
}

export async function getDocument(
  runId: string,
  docId: GeneratedDocId,
): Promise<DocumentRow | null> {
  const db = getServerClient();
  const { data, error } = await db
    .from("generated_documents")
    .select("*")
    .eq("run_id", runId)
    .eq("doc_id", docId)
    .maybeSingle();
  if (error) throw new Error(`getDocument: ${error.message}`);
  return rowToDocument(data as Record<string, unknown> | null);
}

export async function getDocuments(runId: string): Promise<DocumentRow[]> {
  const db = getServerClient();
  const { data, error } = await db
    .from("generated_documents")
    .select("*")
    .eq("run_id", runId);
  if (error) throw new Error(`getDocuments: ${error.message}`);
  return ((data ?? []) as Record<string, unknown>[])
    .map(rowToDocument)
    .filter((d): d is DocumentRow => d !== null);
}

interface UpsertDocumentInput {
  docId: GeneratedDocId;
  template: string;
  content: DocumentContent;
  fieldEditability: FieldEditabilityMap;
  source: "live" | "fixture";
  generatedBy: string;
}

export async function upsertDocument(
  runId: string,
  input: UpsertDocumentInput,
): Promise<void> {
  const db = getServerClient();
  const { error } = await db.from("generated_documents").upsert(
    {
      run_id: runId,
      doc_id: input.docId,
      template: input.template,
      content: input.content,
      field_editability: input.fieldEditability,
      source: input.source,
      generated_by: input.generatedBy,
      generated_at: new Date().toISOString(),
    },
    { onConflict: "run_id,doc_id" },
  );
  if (error) throw new Error(`upsertDocument: ${error.message}`);
}

/**
 * Enforce the dependency DAG at generation time: every prerequisite document must
 * already exist. `prereqDocIds` is computed by the caller from the DAG (the rulebook
 * is the single source of truth for order — golden rule #1). Throws otherwise.
 */
export async function assertPrereqsGenerated(
  runId: string,
  docId: GeneratedDocId,
  prereqDocIds: GeneratedDocId[],
): Promise<void> {
  if (prereqDocIds.length === 0) return;
  const existing = new Set((await getDocuments(runId)).map((d) => d.docId));
  const missing = prereqDocIds.filter((p) => !existing.has(p));
  if (missing.length > 0) throw new PrereqNotGeneratedError(docId, missing);
}

export interface AuditEntry {
  actor: string;
  action: string;
  target?: string;
  detail?: unknown;
}

export interface AuditLogRow {
  id: string;
  actor: string | null;
  action: string;
  target: string | null;
  detail: unknown;
  createdAt: string;
}

/** Read the append-only audit trail, newest first (M6 activity feed seed). */
export async function getAuditLog(runId: string): Promise<AuditLogRow[]> {
  const db = getServerClient();
  const { data, error } = await db
    .from("audit_log")
    .select("id, actor, action, target, detail, created_at")
    .eq("run_id", runId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`getAuditLog: ${error.message}`);
  return ((data ?? []) as Record<string, unknown>[]).map((d) => ({
    id: d.id as string,
    actor: (d.actor ?? null) as string | null,
    action: d.action as string,
    target: (d.target ?? null) as string | null,
    detail: d.detail ?? null,
    createdAt: d.created_at as string,
  }));
}

/** Append-only audit trail (who / what / when). */
export async function appendAudit(runId: string, entry: AuditEntry): Promise<void> {
  const db = getServerClient();
  const { error } = await db.from("audit_log").insert({
    run_id: runId,
    actor: entry.actor,
    action: entry.action,
    target: entry.target ?? null,
    detail: entry.detail ?? null,
  });
  if (error) throw new Error(`appendAudit: ${error.message}`);
}

/**
 * Pure gate decision (unit-testable without the DB): the spec must exist AND be
 * locked, else generation is refused. This is the one place the rule lives.
 */
export function specLockGate(spec: SpecRow | null, runId: string): SpecRow {
  if (!spec || spec.status !== "locked") {
    throw new SpecNotLockedError(runId);
  }
  return spec;
}

/**
 * Hard precondition for ALL document generation (golden rule #2). Every future
 * generation endpoint (M4 /api/generate-document, RTM, VSR, …) must call this as
 * its first line. Throws SpecNotLockedError unless the spec is locked.
 */
export async function assertSpecLocked(runId: string): Promise<SpecRow> {
  return specLockGate(await getSpec(runId), runId);
}
