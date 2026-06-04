import type { DocId } from "../agents/rulebook.types";

// Sign-off routing for the demo: a single approver signs every step, but each
// document carries the role it would be routed to in a production envelope. This is
// presentation/metadata only — the signature GATE itself (Locked→…→Signed and the
// unlock of the next document) lives in lib/workflow/stateMachine.ts. Production
// multi-signer routing is explicitly out of MVP scope (CLAUDE.md golden rule #5).

export const SIGNER_ROLES: Record<string, string> = {
  urs: "Validation Lead",
  iq: "Quality Assurance",
  oq: "Validation Lead",
  pq: "Validation Lead",
  rtm: "Quality Assurance",
  vsr: "Quality Director",
};

export function roleFor(docId: DocId | string): string {
  return SIGNER_ROLES[docId] ?? "Validation Lead";
}

/** Demo default approver (matches docs/qualforge-ui-mock.html). */
export const DEFAULT_SIGNER_NAME = "RJ Bora";
