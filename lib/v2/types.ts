/** Shared v2 view-model types. Production shapes re-exported where they exist. */

export type { WorkflowState, DocStatus, RequiredApprover, CollectedSignature } from "@/lib/workflow/stateMachine";
export type { RoutedDocument, RequiredDoc } from "@/lib/agents/router";
export type { AuditItem } from "@/components/activity/AuditFeed";

export interface V2OrgUser {
  id: string;
  full_name: string;
  role: string;
  email?: string;
  last_active_at?: string;
  qualification_tags?: string[];
}

export interface V2EquipmentProject {
  id: string;
  runId: string;
  /** Raw equipment label (the run's intake label) — used for intake-prefill links. */
  nickname: string;
  /** Display equipment TYPE, title-cased (e.g. "Rotary Tablet Press") or "Unknown". */
  equipmentType: string;
  manufacturer: string;
  model: string;
  signed: number;
  totalSteps: number;
  status: "locked" | "active" | "inprogress" | "awaiting" | "signed";
  statusLabel: string;
  started: string;
  updated: string;
  ownerInitials: string;
  ownerName: string;
}

export interface V2WorkflowRow {
  runId: string;
  equipment: string;
  manufacturer: string;
  model: string;
  currentStep: string;
  currentStatus: "locked" | "active" | "inprogress" | "awaiting" | "signed";
  signed: number;
  totalSteps: number;
  ownerInitials: string;
  ownerName: string;
  started: string;
  updated: string;
}

export interface V2QueueRow {
  id: string;
  runId: string;
  docId: string;
  equipmentLabel: string;
  stage: string;
  statusKind: "review" | "comments" | "sign";
  statusLabel: string;
  openComments: number;
  submittedBy: string;
  age: string;
}

export interface V2CompletedBinder {
  runId: string;
  equipment: string;
  completedAt: string;
  signedCount: number;
  totalSteps: number;
  filename: string;
  exportedBy: string;
  exportedRole: string;
}
