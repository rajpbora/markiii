/** v2 wizard route builders — passed into shared production wizard islands. */

export const V2_WIZARD_PATHS = {
  verify: (runId: string) => `/verify?run=${encodeURIComponent(runId)}`,
  gaps: (runId: string) => `/gaps?run=${encodeURIComponent(runId)}`,
  workspace: (runId: string) => `/workspace?run=${encodeURIComponent(runId)}`,
  intake: "/intake",
  dashboard: "/dashboard",
} as const;
