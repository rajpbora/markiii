import type {
  V2CompletedBinder,
  V2EquipmentProject,
  V2OrgUser,
  V2QueueRow,
  V2WorkflowRow,
} from "./types";

export const MOCK_TEAM: V2OrgUser[] = [
  {
    id: "user-rb",
    full_name: "RJ Bora",
    role: "Validation Lead",
    email: "r.bora@nordia-pharma.com",
    last_active_at: "2026-06-05T14:20:00Z",
    qualification_tags: ["Validation Lead", "URS reviewer"],
  },
  {
    id: "user-st",
    full_name: "S. Tan",
    role: "Quality Assurance",
    email: "s.tan@nordia-pharma.com",
    last_active_at: "2026-06-05T12:05:00Z",
    qualification_tags: ["QA reviewer", "IQ witness"],
  },
  {
    id: "user-lr",
    full_name: "L. Reyes",
    role: "Qualification Engineer",
    email: "l.reyes@nordia-pharma.com",
    last_active_at: "2026-06-05T09:40:00Z",
    qualification_tags: ["IQ executor", "OQ executor"],
  },
  {
    id: "user-mv",
    full_name: "M. Voss",
    role: "Manufacturing Science",
    email: "m.voss@nordia-pharma.com",
    last_active_at: "2026-06-04T16:10:00Z",
    qualification_tags: ["PQ owner"],
  },
];

export const MOCK_TEAM_ACTIVITY: Record<string, { ts: string; text: string }[]> = {
  "user-rb": [
    { ts: "2026-06-05T10:42:00Z", text: "Signed URS · Tablet Press — Suite B" },
    { ts: "2026-06-04T15:10:00Z", text: "Assigned as approver on OQ · Tablet Press" },
    { ts: "2026-06-03T09:05:00Z", text: "Locked specifications · Fluid-Bed Dryer" },
  ],
  "user-st": [
    { ts: "2026-06-05T08:30:00Z", text: "Signed VSR · Capsule Filler — Suite A" },
    { ts: "2026-06-02T14:22:00Z", text: "Returned OQ · Blister Line" },
    { ts: "2026-06-01T11:00:00Z", text: "Assigned as approver on IQ · Coater" },
  ],
  "user-lr": [
    { ts: "2026-06-05T07:15:00Z", text: "Submitted IQ execution · Tablet Press" },
    { ts: "2026-06-04T16:40:00Z", text: "Witnessed IQ-003 · Tablet Press" },
  ],
  "user-mv": [
    { ts: "2026-06-02T13:05:00Z", text: "Edited PQ acceptance criteria · Blister Line" },
    { ts: "2026-05-30T10:20:00Z", text: "Opened URS · Blister Line" },
  ],
};

export function getTeamMember(id: string): V2OrgUser | undefined {
  return MOCK_TEAM.find((u) => u.id === id);
}

export const MOCK_EQUIPMENT_PROJECTS: V2EquipmentProject[] = [
  {
    id: "eq-tablet-b",
    runId: "run-sejong-demo",
    nickname: "Tablet Press — Suite B",
    equipmentType: "Rotary Tablet Press",
    manufacturer: "Sejong Pharmatech",
    model: "GRC-15S",
    signed: 2,
    totalSteps: 6,
    status: "awaiting",
    statusLabel: "In progress",
    started: "3d ago",
    updated: "2h ago",
    ownerInitials: "RB",
    ownerName: "RJ Bora",
  },
  {
    id: "eq-capsule-a",
    runId: "run-capsule-demo",
    nickname: "Capsule Filler — Suite A",
    equipmentType: "Capsule Filler",
    manufacturer: "Bosch",
    model: "GKF 2500",
    signed: 6,
    totalSteps: 6,
    status: "signed",
    statusLabel: "Complete",
    started: "5d ago",
    updated: "Yesterday",
    ownerInitials: "ST",
    ownerName: "S. Tan",
  },
  {
    id: "eq-fbd",
    runId: "run-fbd-demo",
    nickname: "Fluid-Bed Dryer",
    equipmentType: "Fluid-Bed Dryer",
    manufacturer: "Glatt",
    model: "GPCG 30",
    signed: 0,
    totalSteps: 6,
    status: "inprogress",
    statusLabel: "Extracting spec",
    started: "2d ago",
    updated: "18m ago",
    ownerInitials: "RB",
    ownerName: "RJ Bora",
  },
  {
    id: "eq-blister",
    runId: "run-blister-demo",
    nickname: "Blister Line",
    equipmentType: "Blister Packaging Line",
    manufacturer: "IMA",
    model: "C80",
    signed: 0,
    totalSteps: 6,
    status: "active",
    statusLabel: "URS active",
    started: "4d ago",
    updated: "3d ago",
    ownerInitials: "MV",
    ownerName: "M. Voss",
  },
  {
    id: "eq-coater",
    runId: "run-coater-demo",
    nickname: "Coater",
    equipmentType: "Tablet Coater",
    manufacturer: "O'Hara",
    model: "LabCoat IIX",
    signed: 0,
    totalSteps: 6,
    status: "locked",
    statusLabel: "New",
    started: "Last week",
    updated: "Last week",
    ownerInitials: "ST",
    ownerName: "S. Tan",
  },
];

export const MOCK_WORKFLOW_ROWS: V2WorkflowRow[] = MOCK_EQUIPMENT_PROJECTS.map((p) => ({
  runId: p.runId,
  equipment: p.equipmentType,
  manufacturer: p.manufacturer,
  model: p.model,
  currentStep:
    p.signed >= 6
      ? "VSR — Signed"
      : p.signed >= 2
        ? "OQ — Awaiting signature"
        : p.status === "inprogress"
          ? "Spec verification"
          : p.status === "active"
            ? "URS — Active"
            : "Intake",
  currentStatus: p.status,
  signed: p.signed,
  totalSteps: p.totalSteps,
  ownerInitials: p.ownerInitials,
  ownerName: p.ownerName,
  started: p.started,
  updated: p.updated,
}));

export const MOCK_QUEUE_ROWS: V2QueueRow[] = [
  {
    id: "q-1",
    runId: "run-sejong-demo",
    docId: "oq",
    equipmentLabel: "Tablet Press · GRC-15S",
    stage: "OQ",
    statusKind: "sign",
    statusLabel: "Awaiting your signature",
    openComments: 0,
    submittedBy: "S. Tan",
    age: "18m",
  },
  {
    id: "q-2",
    runId: "run-sejong-demo",
    docId: "urs",
    equipmentLabel: "Tablet Press · GRC-15S",
    stage: "URS",
    statusKind: "review",
    statusLabel: "Needs your review",
    openComments: 2,
    submittedBy: "RJ Bora",
    age: "1h",
  },
  {
    id: "q-3",
    runId: "run-capsule-demo",
    docId: "urs",
    equipmentLabel: "Capsule Filler · GKF 2500",
    stage: "URS",
    statusKind: "comments",
    statusLabel: "3 comments to resolve",
    openComments: 3,
    submittedBy: "M. Voss",
    age: "2h",
  },
  {
    id: "q-4",
    runId: "run-fbd-demo",
    docId: "iq",
    equipmentLabel: "Fluid-Bed Dryer · GPCG 30",
    stage: "IQ",
    statusKind: "review",
    statusLabel: "Needs your review",
    openComments: 0,
    submittedBy: "L. Reyes",
    age: "3h",
  },
  {
    id: "q-5",
    runId: "run-blister-demo",
    docId: "pq",
    equipmentLabel: "Blister Line · C80",
    stage: "PQ",
    statusKind: "sign",
    statusLabel: "Awaiting your signature",
    openComments: 1,
    submittedBy: "S. Tan",
    age: "Yesterday",
  },
  {
    id: "q-6",
    runId: "run-capsule-demo",
    docId: "oq",
    equipmentLabel: "Capsule Filler · GKF 2500",
    stage: "OQ",
    statusKind: "comments",
    statusLabel: "1 comment to resolve",
    openComments: 1,
    submittedBy: "J. Park",
    age: "Yesterday",
  },
];

export const MOCK_COMPLETED_BINDERS: V2CompletedBinder[] = [
  {
    runId: "run-capsule-demo",
    equipment: "Capsule Filler — Suite A",
    completedAt: "2026-05-28",
    signedCount: 6,
    totalSteps: 6,
    filename: "nordia-capsule-filler-GKF2500-binder.zip",
    exportedBy: "S. Tan",
    exportedRole: "Validation Lead",
  },
  {
    runId: "run-legacy-lyo",
    equipment: "Lyophilizer — Suite C",
    completedAt: "2026-03-14",
    signedCount: 6,
    totalSteps: 6,
    filename: "nordia-lyophilizer-SPScientific-binder.zip",
    exportedBy: "RJ Bora",
    exportedRole: "Validation Lead",
  },
];

export const SEJONG_DEMO_RUN_ID = "run-sejong-demo";
