import rulebook from "@/data/rulebook.json";
import type { Rulebook } from "@/lib/agents/rulebook.types";
import type { AuditItem } from "@/components/activity/AuditFeed";
import type { GeneratedDocId } from "@/lib/schemas/document";
import { buildDag } from "@/lib/workflow/dag";
import type { DocStatus, WorkflowState } from "@/lib/workflow/stateMachine";
import { deriveInitialState } from "@/lib/workflow/stateMachine";

export type V2WorkspaceStatePreset = "locked" | "generating" | "returned";

const CORE_IDS: GeneratedDocId[] = ["urs", "iq", "oq", "pq", "rtm", "vsr"];

function withStatuses(
  statuses: Partial<Record<GeneratedDocId, DocStatus>>,
  patch?: Partial<Record<GeneratedDocId, { returnedReason?: string }>>,
): WorkflowState {
  const dag = buildDag((rulebook as Rulebook).activities[0].documents);
  const base = deriveInitialState(dag);
  const docs = { ...base.docs };
  for (const id of CORE_IDS) {
    const st = statuses[id];
    if (!st) continue;
    docs[id] = {
      ...docs[id],
      status: st,
      returnedReason: patch?.[id]?.returnedReason ?? docs[id].returnedReason,
    };
  }
  const signedOrder = CORE_IDS.filter((id) => docs[id]?.status === "Signed");
  return { docs, signedOrder };
}

export interface V2WorkspaceStateBundle {
  selected: GeneratedDocId;
  workflow: WorkflowState;
  audit: AuditItem[];
  signedCount: number;
}

export function getV2WorkspaceStatePreset(preset: V2WorkspaceStatePreset): V2WorkspaceStateBundle {
  switch (preset) {
    case "locked":
      return {
        selected: "oq",
        workflow: withStatuses({
          urs: "Active",
          iq: "Locked",
          oq: "Locked",
          pq: "Locked",
          rtm: "Locked",
          vsr: "Locked",
        }),
        signedCount: 0,
        audit: [
          {
            id: "st-locked-1",
            actor: "QualForge",
            action: "activate_document",
            target: "urs",
            detail: { note: "URS activated" },
            ts: "2026-06-05T09:14:00Z",
          },
        ],
      };
    case "generating":
      return {
        selected: "iq",
        workflow: withStatuses({
          urs: "Signed",
          iq: "InProgress",
          oq: "Locked",
          pq: "Locked",
          rtm: "Locked",
          vsr: "Locked",
        }),
        signedCount: 1,
        audit: [
          {
            id: "st-gen-1",
            actor: "RJ Bora — Validation Lead",
            action: "sign_document",
            target: "urs",
            ts: "2026-06-05T09:31:00Z",
          },
          {
            id: "st-gen-2",
            actor: "QualForge",
            action: "activate_document",
            target: "iq",
            detail: { note: "IQ activated" },
            ts: "2026-06-05T09:31:00Z",
          },
        ],
      };
    case "returned":
      return {
        selected: "iq",
        workflow: withStatuses(
          {
            urs: "Signed",
            iq: "Returned",
            oq: "Locked",
            pq: "Locked",
            rtm: "Locked",
            vsr: "Locked",
          },
          {
            iq: {
              returnedReason:
                "IQ-005 references 316L material certs, but the spec field is still flagged “Confirm w/ vendor.” Please verify the material certificate before re-submitting.",
            },
          },
        ),
        signedCount: 1,
        audit: [
          {
            id: "st-ret-1",
            actor: "S. Tan — Quality Assurance",
            action: "return_document",
            target: "iq",
            ts: "2026-06-05T11:02:00Z",
            fresh: true,
          },
          {
            id: "st-ret-2",
            actor: "RJ Bora — Validation Lead",
            action: "sign_document",
            target: "urs",
            ts: "2026-06-05T09:31:00Z",
          },
        ],
      };
  }
}
