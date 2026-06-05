import type { WorkflowState } from "@/lib/workflow/stateMachine";
import type { RoutedDocument, RequiredDoc } from "@/lib/agents/router";
import type { AuditItem } from "@/components/activity/AuditFeed";
import type { InitialDoc } from "@/components/workspace/WorkspaceClient";
import { loadWorkspaceProps } from "./server";

/** Props shape shared by WorkspaceClient and V2WorkspaceClient. */
export interface V2WorkspaceProps {
  runId: string;
  equipmentLabel: string;
  documents: RoutedDocument[];
  additionalRequired?: RequiredDoc[];
  initialState: WorkflowState;
  initialDocs: InitialDoc[];
  initialAudit: AuditItem[];
}

/** Map a live run fetch into v2 workspace props. */
export async function fromRunState(runId: string): Promise<V2WorkspaceProps | null> {
  return loadWorkspaceProps(runId);
}

export function toWorkflowState(_props: V2WorkspaceProps): WorkflowState {
  throw new Error("lib/v2/adapters/workspace.toWorkflowState — not wired");
}
