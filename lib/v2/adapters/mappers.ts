import type { RoutingResult } from "@/lib/agents/router";
import type { WorkflowState, DocStatus } from "@/lib/workflow/stateMachine";
import type { AwaitingRow } from "@/lib/db/queries";
import type {
  V2CompletedBinder,
  V2EquipmentProject,
  V2QueueRow,
  V2WorkflowRow,
} from "../types";

const CORE_STEP_COUNT = 6;

/** Shown wherever an equipment type / manufacturer / model hasn't been identified. */
const PLACEHOLDER = "Unknown";

/** Title-case a normalized type label ("rotary tablet press" → "Rotary Tablet Press"). */
function titleCase(s: string): string {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Treat empty/whitespace, gap markers, and dash/N-A/Unknown tokens as "not identified" so
 * they fall through to the placeholder instead of rendering literally.
 */
function cleanValue(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (!t) return undefined;
  if (t.startsWith("[")) return undefined; // [GAP: …] / [NEEDS SME REVIEW]
  const low = t.toLowerCase();
  if (["n/a", "na", "—", "-", "--", "unknown"].includes(low)) return undefined;
  return t;
}

/** Display equipment type: prefer the canonical profile type, then the router's extraction. */
function displayEquipmentType(
  profileType: string | null | undefined,
  routing: RoutingResult | null | undefined,
): string {
  const t =
    cleanValue(profileType) ?? cleanValue(routing?.extractedEquipment?.equipmentType);
  return t ? titleCase(t) : PLACEHOLDER;
}

/** "Sejong · GRC-15S" / "Sejong · Unknown" / a single "Unknown" when both are missing. */
export function manufacturerModelLabel(manufacturer: string, model: string): string {
  if (manufacturer === PLACEHOLDER && model === PLACEHOLDER) return PLACEHOLDER;
  return `${manufacturer} · ${model}`;
}

export function formatRelativeTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const secs = Math.floor(ms / 1000);
  if (secs < 5) return "Just now";
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function countCoreSigned(state: WorkflowState | null | undefined): number {
  if (!state) return 0;
  return Object.values(state.docs).filter((d) => !d.isDeferred && d.status === "Signed")
    .length;
}

function activeDocStatus(state: WorkflowState | null | undefined): DocStatus | null {
  if (!state) return null;
  const core = Object.values(state.docs).filter((d) => !d.isDeferred);
  const awaiting = core.find((d) => d.status === "AwaitingSignature");
  if (awaiting) return "AwaitingSignature";
  const active = core.find((d) => d.status === "Active" || d.status === "InProgress");
  return active?.status ?? null;
}

export function deriveEquipmentStatus(input: {
  hasRun: boolean;
  specLocked: boolean;
  workflow: WorkflowState | null;
}): { status: V2EquipmentProject["status"]; statusLabel: string } {
  if (!input.hasRun) {
    return { status: "locked", statusLabel: "New" };
  }
  const signed = countCoreSigned(input.workflow);
  if (signed >= CORE_STEP_COUNT) {
    return { status: "signed", statusLabel: "Complete" };
  }
  const active = activeDocStatus(input.workflow);
  if (!input.specLocked) {
    return { status: "inprogress", statusLabel: "Spec verification" };
  }
  if (active === "AwaitingSignature") {
    return { status: "awaiting", statusLabel: "Awaiting signature" };
  }
  if (active === "InProgress") {
    return { status: "inprogress", statusLabel: "In progress" };
  }
  const activeId = Object.values(input.workflow?.docs ?? {}).find(
    (d) => !d.isDeferred && d.status === "Active",
  )?.id;
  if (activeId) {
    return { status: "active", statusLabel: `${activeId.toUpperCase()} active` };
  }
  return { status: "inprogress", statusLabel: "In progress" };
}

export function currentStepLabel(
  workflow: WorkflowState | null,
  specLocked: boolean,
): string {
  if (!workflow) return "Intake";
  if (!specLocked) return "Spec verification";
  const signed = countCoreSigned(workflow);
  if (signed >= CORE_STEP_COUNT) return "VSR — Signed";
  const awaiting = Object.entries(workflow.docs).find(
    ([, d]) => !d.isDeferred && d.status === "AwaitingSignature",
  );
  if (awaiting) return `${awaiting[0].toUpperCase()} — Awaiting signature`;
  const active = Object.entries(workflow.docs).find(
    ([, d]) => !d.isDeferred && (d.status === "Active" || d.status === "InProgress"),
  );
  if (active) return `${active[0].toUpperCase()} — ${active[1].status === "InProgress" ? "Generating" : "Active"}`;
  return "Workspace";
}

function equipmentNames(
  routing: RoutingResult | null | undefined,
  specManufacturer?: string | null,
  specModel?: string | null,
): { manufacturer: string; model: string } {
  const extracted = routing?.extractedEquipment;
  // Prefer the SME-extracted/confirmed spec values, then the router's intake extraction.
  return {
    manufacturer:
      cleanValue(specManufacturer) ?? cleanValue(extracted?.manufacturer) ?? PLACEHOLDER,
    model: cleanValue(specModel) ?? cleanValue(extracted?.model) ?? PLACEHOLDER,
  };
}

export function toEquipmentProject(input: {
  equipmentId: string;
  label: string;
  runId?: string;
  startedAt: string;
  updatedAt: string;
  workflow: WorkflowState | null;
  routing: RoutingResult | null;
  specLocked: boolean;
  ownerName: string;
  /** Canonical equipment type from the QualificationProfile (drives the display type). */
  equipmentType?: string | null;
  /** SME-extracted manufacturer/model from the locked-or-draft equipment spec. */
  specManufacturer?: string | null;
  specModel?: string | null;
}): V2EquipmentProject {
  const { manufacturer, model } = equipmentNames(
    input.routing,
    input.specManufacturer,
    input.specModel,
  );
  const { status, statusLabel } = deriveEquipmentStatus({
    hasRun: !!input.runId,
    specLocked: input.specLocked,
    workflow: input.workflow,
  });
  const signed = countCoreSigned(input.workflow);
  return {
    id: input.equipmentId,
    runId: input.runId ?? "",
    nickname: input.label,
    equipmentType: displayEquipmentType(input.equipmentType, input.routing),
    manufacturer,
    model,
    signed,
    totalSteps: CORE_STEP_COUNT,
    status,
    statusLabel,
    started: formatRelativeTime(input.startedAt),
    updated: formatRelativeTime(input.updatedAt),
    ownerInitials: initialsFromName(input.ownerName),
    ownerName: input.ownerName,
  };
}

export function toWorkflowRow(
  project: V2EquipmentProject,
  workflow?: WorkflowState | null,
  specLocked = true,
): V2WorkflowRow {
  return {
    runId: project.runId,
    equipment: project.equipmentType,
    manufacturer: project.manufacturer,
    model: project.model,
    currentStep: workflow
      ? currentStepLabel(workflow, specLocked)
      : project.statusLabel,
    currentStatus: project.status,
    signed: project.signed,
    totalSteps: project.totalSteps,
    ownerInitials: project.ownerInitials,
    ownerName: project.ownerName,
    started: project.started,
    updated: project.updated,
  };
}

export function awaitingToQueueRows(
  rows: AwaitingRow[],
  submitterById: Map<string, string> = new Map(),
): V2QueueRow[] {
  return rows.map((r) => ({
    id: `${r.run_id}-${r.doc_id}`,
    runId: r.run_id,
    docId: r.doc_id,
    equipmentLabel: r.equipment_label,
    stage: r.doc_id.toUpperCase(),
    statusKind: "sign",
    statusLabel: "Awaiting your signature",
    // No comments table yet — placeholder, see docs/FRONTEND-STATUS.md.
    openComments: 0,
    submittedBy:
      (r.assigned_by ? submitterById.get(r.assigned_by) : undefined) ?? "Assigned approver",
    age: r.assigned_at ? formatRelativeTime(r.assigned_at) : "Pending",
  }));
}

export function toCompletedBinder(input: {
  runId: string;
  equipmentLabel: string;
  binderPath: string;
  workflow: WorkflowState | null;
  completedAt: string;
  exportedBy: string;
  exportedRole: string;
}): V2CompletedBinder {
  const signed = countCoreSigned(input.workflow);
  const filename = input.binderPath.split("/").pop() ?? `qualforge-${input.runId}-binder.zip`;
  return {
    runId: input.runId,
    equipment: input.equipmentLabel,
    completedAt: formatRelativeTime(input.completedAt),
    signedCount: signed,
    totalSteps: CORE_STEP_COUNT,
    filename,
    exportedBy: input.exportedBy,
    exportedRole: input.exportedRole,
  };
}
