/** v2 wizard route builders — passed into shared production wizard islands. */

export const V2_WIZARD_PATHS = {
  verify: (runId: string) => `/v2/verify?run=${encodeURIComponent(runId)}`,
  gaps: (runId: string) => `/v2/gaps?run=${encodeURIComponent(runId)}`,
  workspace: (runId: string) => `/v2/workspace?run=${encodeURIComponent(runId)}`,
  intake: "/v2/intake",
  dashboard: "/v2/dashboard",
} as const;
