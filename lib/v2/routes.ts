/** All v2 routes — used by the /screens dev gallery and V2Nav. */

export interface V2RouteEntry {
  href: string;
  label: string;
  section: string;
  note?: string;
}

export const V2_ROUTES: V2RouteEntry[] = [
  { href: "/login", label: "Sign in", section: "Access" },
  { href: "/signup", label: "Create account", section: "Access" },
  { href: "/lifecycle", label: "Process map", section: "CQV lifecycle" },
  { href: "/project-plan", label: "Project plan", section: "Initiation" },
  { href: "/dashboard", label: "Dashboard — equipment", section: "Hub" },
  { href: "/workflows", label: "Ongoing workflows", section: "Hub" },
  { href: "/queue", label: "Review & routing queue", section: "Hub" },
  { href: "/downloads", label: "Completed binders", section: "Hub" },
  { href: "/team", label: "Team roster", section: "Hub" },
  { href: "/profile", label: "My profile", section: "Hub" },
  { href: "/intake", label: "Equipment intake", section: "Wizard" },
  { href: "/verify", label: "Spec-verification gate", section: "Wizard" },
  { href: "/gaps", label: "Gap elicitation", section: "Wizard" },
  { href: "/workspace", label: "Workspace (sign → unlock)", section: "Workspace", note: "interactive" },
  { href: "/workspace/locked", label: "Locked document", section: "Workspace states" },
  { href: "/workspace/generating", label: "Generating (skeleton)", section: "Workspace states" },
  { href: "/workspace/returned", label: "Returned / rejected", section: "Workspace states" },
  { href: "/empty", label: "Empty / pre-intake", section: "Workspace states" },
  { href: "/execution", label: "Execute protocol", section: "Field execution", note: "interactive" },
];

export const V2_HUB_LINKS = [
  { href: "/dashboard", label: "Equipment" },
  { href: "/workflows", label: "Workflows" },
  { href: "/queue", label: "Queue" },
  { href: "/downloads", label: "Downloads" },
  { href: "/team", label: "Team" },
] as const;
