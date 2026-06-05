import type { V2OrgUser } from "./types";

export const MOCK_CURRENT_USER: V2OrgUser = {
  id: "user-rb",
  full_name: "RJ Bora",
  role: "Validation Lead",
  email: "r.bora@nordia-pharma.com",
  last_active_at: new Date().toISOString(),
  qualification_tags: ["Validation Lead", "URS reviewer"],
};

export const MOCK_ORG_LABEL = "Nordia Pharma — Single org workspace";

export const MOCK_MEMBER_SINCE = "March 2026";
