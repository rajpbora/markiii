import rulebook from "@/data/rulebook.json";
import ursJson from "@/data/fixtures/sejong-urs.json";
import iqJson from "@/data/fixtures/sejong-iq.json";
import oqJson from "@/data/fixtures/sejong-oq.json";
import pqJson from "@/data/fixtures/sejong-pq.json";
import vsrJson from "@/data/fixtures/sejong-vsr.json";
import type { Rulebook } from "@/lib/agents/rulebook.types";
import type { RoutedDocument } from "@/lib/agents/router";
import { deriveRtm } from "@/lib/agents/rtm";
import type { DocumentContent, GeneratedDocId } from "@/lib/schemas/document";
import type { QualificationProtocol } from "@/lib/schemas/testScript";
import type { UrsDocument } from "@/lib/schemas/urs";
import {
  protocolEditabilityMap,
  ursEditabilityMap,
  vsrEditabilityMap,
} from "@/lib/schemas/fieldEditability";
import { buildDag } from "@/lib/workflow/dag";
import { assignApprovers, deriveInitialState } from "@/lib/workflow/stateMachine";
import { roleFor } from "@/lib/workflow/signing";
import type { V2WorkspaceProps } from "./adapters/workspace";
import { MOCK_CURRENT_USER } from "./mock-current-user";
import { SEJONG_DEMO_RUN_ID } from "./mock-fixtures";

export const V2_EQUIPMENT_LABEL = "Sejong GRC-15S Rotary Tablet Press";

function stripProtocol(content: DocumentContent & { kind: "protocol" }): QualificationProtocol {
  const { kind: _k, ...rest } = content;
  return rest;
}

function stripUrs(content: DocumentContent & { kind: "urs" }): UrsDocument {
  const { kind: _k, ...rest } = content;
  return rest;
}

export function getV2MockRouting(): RoutedDocument[] {
  const activity = (rulebook as Rulebook).activities[0];
  const dag = buildDag(activity.documents);
  return dag.order.map((id) => {
    const node = dag.nodes.get(id)!;
    const rule = activity.documents.find((d) => d.id === id)!;
    return {
      id,
      name: node.name,
      template: rule.template,
      dependsOn: [...node.dependsOn],
      isMvp: node.isMvp,
      isDerived: node.isDerived,
      isTerminal: node.isTerminal,
      isDeferred: node.isDeferred,
    };
  });
}

function buildInitialDocs(): V2WorkspaceProps["initialDocs"] {
  const ursContent = ursJson.content as DocumentContent & { kind: "urs" };
  const iqContent = iqJson.content as DocumentContent & { kind: "protocol" };
  const oqContent = oqJson.content as DocumentContent & { kind: "protocol" };
  const pqContent = pqJson.content as DocumentContent & { kind: "protocol" };
  const vsrContent = vsrJson.content as DocumentContent & { kind: "vsr" };

  const ursBody = stripUrs(ursContent);
  const iqBody = stripProtocol(iqContent);
  const oqBody = stripProtocol(oqContent);
  const pqBody = stripProtocol(pqContent);
  const { kind: _vk, ...vsrBody } = vsrContent;

  const rtm = deriveRtm(ursBody, iqBody, oqBody, pqBody);

  const docs: V2WorkspaceProps["initialDocs"] = [
    {
      docId: "urs",
      content: ursContent,
      fieldEditability: ursEditabilityMap(ursBody),
      source: "fixture",
    },
    {
      docId: "iq",
      content: iqContent,
      fieldEditability: protocolEditabilityMap(iqBody),
      source: "fixture",
    },
    {
      docId: "oq",
      content: oqContent,
      fieldEditability: protocolEditabilityMap(oqBody),
      source: "fixture",
    },
    {
      docId: "pq",
      content: pqContent,
      fieldEditability: protocolEditabilityMap(pqBody),
      source: "fixture",
    },
    {
      docId: "rtm",
      content: rtm.content,
      fieldEditability: rtm.fieldEditability,
      source: "fixture",
    },
    {
      docId: "vsr",
      content: { kind: "vsr", ...vsrBody },
      fieldEditability: vsrEditabilityMap(vsrBody),
      source: "fixture",
    },
  ];

  return docs;
}

function buildInitialWorkflow() {
  const activity = (rulebook as Rulebook).activities[0];
  const dag = buildDag(activity.documents);
  let state = deriveInitialState(dag);

  // Pre-assign the signed-in user on URS so the demo can sign immediately.
  const activeId = (Object.values(state.docs).find((d) => d.status === "Active")?.id ??
    "urs") as GeneratedDocId;
  state = assignApprovers(state, activeId, [
    {
      userId: MOCK_CURRENT_USER.id,
      name: MOCK_CURRENT_USER.full_name,
      role: roleFor(activeId),
    },
  ]);

  return state;
}

/** Offline Sejong workspace bootstrap — mirrors a fully generated Core-6 run. */
export function buildV2WorkspaceProps(runId = SEJONG_DEMO_RUN_ID): V2WorkspaceProps {
  return {
    runId,
    equipmentLabel: V2_EQUIPMENT_LABEL,
    documents: getV2MockRouting(),
    additionalRequired: [],
    initialState: buildInitialWorkflow(),
    initialDocs: buildInitialDocs(),
    initialAudit: [
      {
        id: "audit-v2-bootstrap",
        actor: "QualForge",
        action: "documents_ready",
        target: "urs",
        detail: { note: "v2 mock — Sejong fixtures loaded offline" },
        ts: new Date().toISOString(),
      },
    ],
  };
}
