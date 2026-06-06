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
| `/dashboard` | `V2Dashboard` | `loadEquipmentProjects`, `loadQueueRows` — equipment + live **Started / Updated** times |
| `/workflows` | `V2Workflows` | `loadWorkflowRows` — incl. live Started/Updated |
| `/queue` | `V2ReviewQueue` | `loadQueueRows` — live **age** + **submitted-by** (see placeholder note for comments) |
| `/downloads` | `V2Downloads` | `loadCompletedBinders`, `/api/export` — live **exported-by** (run owner) |
| `/team` | `V2TeamRoster` | `loadTeamMembers` (`/api/users`) — name + role (see placeholder note below) |
| `/profile` | `V2Profile` | `loadCurrentUser` / `/api/me` — incl. live **Member since** + **Organization** |

**Live relative times.** Equipment cards/workflows show **"Started Xs ago · Updated Ys ago"**:
`Started` = `runs.created_at`; `Updated` = `MAX(audit_log.created_at)` per run (every edit/sign
appends an audit row), via `lastActivityForRuns` + `formatRelativeTime` (compact `s/m/h/d`). The
dashboard now lists created equipment because `/api/route-activity` creates the parent `equipment`
row (owned by the user) when intake starts without one.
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

### Known placeholders to revisit (inside otherwise-LIVE routes)
These fields have **no backing column/table yet**, so they render placeholder values. Kept
deliberately (see decision in the dashboard-live-data task) until a backing source exists:

| Route | Field | Current placeholder | Why / what it needs |
|---|---|---|---|
| `/queue` | `openComments` | `0` | No comments table exists. Needs a `document_comments` table. |
| `/profile` | "Save changes" | toast only, **not persisted** | Needs an update to `profiles.full_name` (+ auth metadata). |
| `/team` & `/team/[userId]` | `email` | hidden when absent | `getOrgUsers` reads `profiles` (no email column); email lives in `auth.users`. |
| `/team/[userId]` | "Last active" | `—` | No `profiles.last_active_at`; could use `auth.users.last_sign_in_at` (admin API). |
| `/team/[userId]` | "Qualification roles" tags | hidden when absent | No `qualification_tags` column on `profiles`. |
| `/team/[userId]` | "Recent activity" timeline | `MOCK_TEAM_ACTIVITY` fixture | Could derive from `audit_log`, but `actor` is free-text, not a user id — needs an actor→user link. |

Now LIVE (previously placeholders): `/profile` Member-since (`profiles.created_at`) + Organization
(`org.name`); `/queue` age (`document_approvers.assigned_at`) + submitted-by
(`document_approvers.assigned_by` → profile name); `/downloads` exported-by (run owner profile).

### Unused showcase components (not on any live route)
`V2VerifyStep`, `V2GapsStep`, `V2SpecFieldRow` were mock versions of the verify/gaps steps.
The live `/verify` and `/gaps` routes use the **production** `SpecGate` / `GapForm` instead,
so these three components are dead code retained for reference only.

## Deferred (documented, not done in this pass)
- Back the remaining placeholders in the table above (comments table; persisted profile save;
  team email / last-active / qualification tags / activity feed).
- `execution`-table persistence; make the `/workspace/*` state showcases render from a real run,
  or remove them.
- Rename `components/v2/` → `components/` and `lib/v2/` → `lib/` and drop the `V2` prefixes.
- Remove the dead `V2VerifyStep` / `V2GapsStep` / `V2SpecFieldRow` (and `lib/v2/wizard-mock`).
