# Frontend status — live vs. placeholder

This catalogs every route in the app after the new design was promoted to the root URL
namespace (the old `/v2/*` prefix was dropped; the previous "v1" screens were retired).
It records which screens are wired to the real backend (**LIVE**) and which still render
**DEMO / placeholder** data so reviewers and the demo operator know what is real.

> Naming note: the components still live under `components/v2/` and helpers under `lib/v2/`
> (the `V2*` prefix is retained). That is internal naming only — there is no `/v2` URL
> anymore. Renaming the folders is a deferred cosmetic cleanup.

## LIVE — wired to the real backend

These read/write real data via `lib/v2/adapters/server.ts`, `lib/db/queries`, or `/api/*`.

| Route | Component | Backed by |
|---|---|---|
| `/login` | `V2SignInForm` | Supabase Auth (`signInWithPassword`) |
| `/signup` | `V2SignUpForm` | Supabase Auth (`signUp` → `handle_new_user` trigger) |
| `/` | redirect → `/dashboard` | — |
| `/dashboard` | `V2Dashboard` | `loadEquipmentProjects`, `loadQueueRows` |
| `/workflows` | `V2Workflows` | `loadWorkflowRows` |
| `/queue` | `V2ReviewQueue` | `loadQueueRows` (`/api/awaiting-signatures`) |
| `/downloads` | `V2Downloads` | `loadCompletedBinders`, `/api/export` |
| `/team` | `V2TeamRoster` | `loadTeamMembers` (`/api/users`) |
| `/team/[userId]` | `V2TeamMemberPage` | `loadTeamMembers` (see placeholder note below) |
| `/profile` | `V2Profile` | `loadCurrentUser` / `/api/me` (see placeholder note below) |
| `/intake` | `V2IntakeStep` | `/api/route-activity`, `/api/upload-brochure` (creates a real run) |
| `/verify` | **`SpecGate`** (production component) | `loadVerifyPageData` → `getRun`/`getSpec`/`getQualificationProfile` |
| `/gaps` | **`GapForm`** (production component) | `loadGapsPageData` → `getRun`/`getSpec`/`getGaps` |
| `/workspace` | `V2WorkspaceClient` | `loadWorkspaceProps`; real sign→unlock via `/api/sign-document`, `/api/generate-run`, `/api/run-state`, `/api/log-edit`, `/api/review-compliance` |

The core demo path is fully live: `/intake → /verify (lock spec) → /gaps → /workspace`,
with **Approve & Sign** flipping a document to Signed and activating the next.

## DEMO / placeholder — not backed by real data

### Whole-route showcases (kept intentionally; index linked from `/screens`)
| Route | What it is | Mock source |
|---|---|---|
| `/screens` | Dev gallery / index of every screen | `lib/v2/mock-current-user` (`MOCK_CURRENT_USER`, `MOCK_ORG_LABEL`) |
| `/lifecycle` | Static CQV process map (URS→IQ→OQ→PQ→RTM→VSR, CSV branch) | static markup, not data-driven |
| `/project-plan` | Static multi-equipment planning matrix | static markup, not data-driven |
| `/execution` | Interactive protocol-execution table (entries are **not persisted**) | `lib/v2/execution-mock` (`V2_EXEC_STEPS`, `V2_EXEC_SEED`) |
| `/workspace/locked` | UI-state showcase of a locked document | `lib/v2/workspace-state-mock`, `lib/v2/workspace-mock` |
| `/workspace/generating` | UI-state showcase of generation skeleton | `lib/v2/workspace-state-mock` |
| `/workspace/returned` | UI-state showcase of a returned/rejected doc | `lib/v2/workspace-state-mock` |
| `/empty` | Empty / pre-intake state showcase | static (`V2EmptyState`) |

### Placeholder fields inside otherwise-LIVE routes
- **`/profile`** — "Member since" and "Organization" come from `lib/v2/mock-current-user`
  (`MOCK_MEMBER_SINCE`, `MOCK_ORG_LABEL`); the "Save changes" button shows a success toast
  but **does not persist** (the toast text says "mock — not persisted yet").
  Real fields: name, email, role.
- **`/team/[userId]`** — the "Recent activity" timeline is fixture data
  (`MOCK_TEAM_ACTIVITY` in `lib/v2/mock-fixtures`). Identity, role, qualification tags,
  and "last active" are real.

### Unused showcase components (not on any live route)
`V2VerifyStep`, `V2GapsStep`, `V2SpecFieldRow` were mock versions of the verify/gaps steps.
The live `/verify` and `/gaps` routes use the **production** `SpecGate` / `GapForm` instead,
so these three components are dead code retained for reference only.

## Deferred (documented, not done in this pass)
- Wire the placeholder fields to real data: profile member-since/org + persisted save;
  team activity timeline (could derive from `audit_log`); execution-table persistence.
- Make the `/workspace/*` state showcases render from a real run, or remove them.
- Rename `components/v2/` → `components/` and `lib/v2/` → `lib/` and drop the `V2` prefixes.
- Remove the dead `V2VerifyStep` / `V2GapsStep` / `V2SpecFieldRow` (and `lib/v2/wizard-mock`).
