/** All v2 routes — used by the /v2 dev gallery and V2Nav. */

export interface V2RouteEntry {
  href: string;
  label: string;
  section: string;
  note?: string;
}

export const V2_ROUTES: V2RouteEntry[] = [
  { href: "/v2/login", label: "Sign in", section: "Access" },
  { href: "/v2/signup", label: "Create account", section: "Access" },
  { href: "/v2/lifecycle", label: "Process map", section: "CQV lifecycle" },
  { href: "/v2/project-plan", label: "Project plan", section: "Initiation" },
  { href: "/v2/dashboard", label: "Dashboard — equipment", section: "Hub" },
  { href: "/v2/workflows", label: "Ongoing workflows", section: "Hub" },
  { href: "/v2/queue", label: "Review & routing queue", section: "Hub" },
  { href: "/v2/downloads", label: "Completed binders", section: "Hub" },
  { href: "/v2/team", label: "Team roster", section: "Hub" },
  { href: "/v2/profile", label: "My profile", section: "Hub" },
  { href: "/v2/intake", label: "Equipment intake", section: "Wizard" },
  { href: "/v2/verify", label: "Spec-verification gate", section: "Wizard" },
  { href: "/v2/gaps", label: "Gap elicitation", section: "Wizard" },
  { href: "/v2/workspace", label: "Workspace (sign → unlock)", section: "Workspace", note: "interactive" },
  { href: "/v2/workspace/locked", label: "Locked document", section: "Workspace states" },
  { href: "/v2/workspace/generating", label: "Generating (skeleton)", section: "Workspace states" },
  { href: "/v2/workspace/returned", label: "Returned / rejected", section: "Workspace states" },
  { href: "/v2/empty", label: "Empty / pre-intake", section: "Workspace states" },
  { href: "/v2/execution", label: "Execute protocol", section: "Field execution", note: "interactive" },
];

export const V2_HUB_LINKS = [
  { href: "/v2/dashboard", label: "Equipment" },
  { href: "/v2/workflows", label: "Workflows" },
  { href: "/v2/queue", label: "Queue" },
  { href: "/v2/downloads", label: "Downloads" },
  { href: "/v2/team", label: "Team" },
] as const;
