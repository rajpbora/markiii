# Claude Code Kickoff — RegFiler (Regulatory Copilot)

Three pieces. Use them in this order:

1. **Save the playbook into the repo** as `docs/playbook.md` (the file from the previous step). Claude Code will read it for full detail.
2. **Drop `CLAUDE.md`** (Block A below) in the repo root. Claude Code auto-loads it as persistent context.
3. **Paste the kickoff prompt** (Block B) as your first message in Claude Code. Then advance with the follow-up prompts (Block C) as you checkpoint each milestone.

> Why split it this way: `CLAUDE.md` holds the non-negotiable constraints so they persist across a long agentic session; the kickoff prompt starts the build with a review gate so you stay in control; the follow-ups let you advance milestone-by-milestone and verify as you go.

---

## BLOCK A — `CLAUDE.md` (copy to repo root)

```markdown
# CLAUDE.md — RegFiler (Regulatory Copilot)

## What we're building
A one-day MVP: the user declares a business activity (e.g., "start a Phase 2 GLP-1 trial in type 2 diabetes") and an agent (1) determines the required regulatory filings, (2) elicits only the missing data, (3) drafts each document against its canonical structure, grounded in real public precedent, with explicit gap-flags for human review. Demo runs on PUBLIC data; the scaling target is HIPAA-protected clinical data + FDA eCTD submissions (documented, not built).

Full spec: `docs/playbook.md`. Seed rulebook: `data/regulatory-map.json`.

## Golden rules — do not violate
1. **The "which documents are required" decision is DETERMINISTIC** — a lookup against the curated rulebook (`data/regulatory-map.json` / Supabase). The LLM only does (a) free-text → activity-key matching and (b) section drafting. The LLM must never invent or assert regulatory requirements.
2. **Build the clinical-trial happy path end-to-end FIRST.** Do not build the device/510(k) document path, a second jurisdiction, real eCTD packaging, CDISC datasets, or PHI handling until the trial path runs end-to-end. The 510(k) branch exists in the rulebook only so the router visibly switches branches — its document output can stay a stub.
3. **One deterministic seeded scenario (GLP-1 / type 2 diabetes) MUST run end-to-end** before we stop — pick activity → required docs → checklist → 3 drafts → compliance checklist → .docx export → audit log.
4. **Every generated draft carries** inline source citations `<source: NCTxxxxxxx>` and explicit `[GAP: …]` / `[NEEDS SME REVIEW]` markers. Unverifiable content is flagged, never fabricated.
5. **Secrets via environment only** (`.env.local`). Never commit keys. Provide `.env.local.example`.
6. **Public data only.** No PHI anywhere in the MVP.
7. **Commit after each milestone** with a clear message. **Typecheck and run** before claiming a milestone is done. Ask before any architectural pivot.

## Stack
- Next.js (App Router, TypeScript) + Tailwind + shadcn/ui. Keep UI a clean 3-step wizard; do not over-invest in styling — function first.
- Supabase (Postgres + pgvector) for the rulebook, intake answers, generated artifacts, and the audit log.
- Anthropic API with tool use, server-side only (API routes). Tools: `route_activity`, `clinicaltrials_search`, `openfda_search`, `retrieve_guidance`, `render_docx`.
- Document export: a TS docx library (e.g. `docx`) or a small Python `python-docx` helper — your call; Markdown/HTML render is an acceptable day-1 fallback.
- Deploy: Vercel.

Models (env-swappable, do not hardcode):
- `ANTHROPIC_MODEL_FAST=claude-sonnet-4-6` — routing, elicitation, compliance pass.
- `ANTHROPIC_MODEL_DRAFT=claude-opus-4-8` — document drafting (highest-quality model on the hardest step).

## Architecture — 6 stages
1. Activity Intake & Router → 2. Requirements & Data Elicitation → 3. Retrieval & Grounding (CT.gov v2 + openFDA + guidance RAG) → 4. Drafting Engine → 5. Compliance / Gap Review → 6. Export + Audit Log.

## Repo structure (create this)
```
/app
  /(wizard)/page.tsx            # step 1: activity intake
  /(wizard)/elicit/page.tsx     # step 2: data checklist
  /(wizard)/review/page.tsx     # step 3: drafts + compliance + export
  /api/route-activity/route.ts
  /api/clinicaltrials/route.ts
  /api/openfda/route.ts
  /api/draft/route.ts
  /api/compliance/route.ts
  /api/export/route.ts
/lib
  /agents/router.ts             # free-text -> activity key (LLM) + rulebook lookup (deterministic)
  /agents/drafter.ts            # section-by-section generation w/ citations + gap markers
  /agents/reviewer.ts           # required-items checklist + regulatory notes
  /clients/ctgov.ts             # typed CT.gov v2 client
  /clients/openfda.ts
  /clients/anthropic.ts
  /schemas/protocol.ts          # SPIRIT 2025 sections
  /schemas/ctgov.ts             # PRS registration fields
  /schemas/icf.ts
  /schemas/indOverview.ts       # CTD Module 2.5 skeleton
  /db/supabase.ts
  /db/queries.ts
/data
  regulatory-map.json           # seed rulebook (from docs/playbook.md §10)
  /fixtures/ctgov-t2d.json      # one cached real CT.gov response for demo fallback
/supabase/migrations
/docs/playbook.md
.env.local.example
```

## Milestones (ordered; commit after each)
- **M0** Scaffold: Next.js + TS + Tailwind + shadcn/ui; Supabase client; env example; Vercel-ready.
- **M1** Rulebook + Router: seed `data/regulatory-map.json`; `route_activity` (LLM match → deterministic lookup); wizard step 1 returns required docs + where each is filed.
- **M2** Data clients: typed `ctgov.ts` (generate from OpenAPI spec; fallback hand-typed) + `openfda.ts`; cache one real CT.gov T2D response to `/data/fixtures`.
- **M3** Elicitation: derive intake checklists from the doc schemas; wizard step 2; pre-fill from the seeded scenario; surface eligibility suggestions pulled from real recruiting T2D trials.
- **M4** Drafting Engine (core): section-by-section drafts for Protocol → CT.gov registration → ICF, each with `<source: NCT…>` citations + `[GAP]`/`[NEEDS SME REVIEW]` markers; render in-app.
- **M5** Compliance/Gap pass: reviewer → required-items checklist (present/missing/needs-review) + regulatory-notes panel (E6(R3) risk-based monitoring; Part 11 flagged for eventual e-submission).
- **M6** Audit log + export: persist artifacts + full provenance (inputs, sources, prompts, outputs, timestamps); `.docx` download.
- **M7** Polish + seed the demo: wire the GLP-1/T2D scenario for a clean end-to-end run; write a 90-second demo checklist.

## API gotchas (get these right)
- **ClinicalTrials.gov v2:** base `https://clinicaltrials.gov/api/v2/`, no key. Dot-notation params (`query.cond`, `query.intr`, `filter.overallStatus`, `fields`, `pageSize`, `format=json`). OpenAPI spec: `https://clinicaltrials.gov/api/oas/v2/ctg-oas-v2.yaml` — generate the typed client from it (e.g. `openapi-typescript`); if the network blocks the fetch, write a minimal hand-typed client from the documented params. The classic v1 API is retired — do not use it. Check `/api/v2/version` for freshness.
- **openFDA:** base `https://api.fda.gov/`, no key (key only raises rate limits). Endpoints: `drug/label`, `drug/event`, `drug/drugsfda`, `device/510k`, `device/classification`, `device/event`, `*/enforcement`. Hard limit: `skip + limit ≤ 25000`.

## Definition of done (demo acceptance)
The seeded GLP-1 / T2D scenario, with no manual code intervention, produces: required document set + filing destinations → a data checklist → three drafts (Protocol, CT.gov registration, ICF) each showing real citations + gap markers → a compliance checklist → a downloadable `.docx` → a visible audit log. App runs locally (`npm run dev`) and typechecks clean.
```

---

## BLOCK B — Kickoff prompt (paste as your first Claude Code message)

```
You are helping me build a hackathon MVP called RegFiler. Read `CLAUDE.md` and `docs/playbook.md` in full before doing anything — they contain the spec, the golden rules, the architecture, the repo structure, the milestone plan, and the API gotchas. Follow them strictly.

This is the start of the build. Do the following, in order:

1. Restate, in no more than 6 lines: the goal, the single most important design constraint (the deterministic rulebook), and the exact file tree you intend to create. Wait for nothing — proceed to step 2 immediately after.

2. Execute Milestone M0 (scaffold) and Milestone M1 (rulebook + router):
   - M0: scaffold Next.js (App Router, TypeScript) + Tailwind + shadcn/ui, a Supabase client, `.env.local.example` (Anthropic + Supabase + the two model env vars), and confirm `npm run dev` boots and typechecks.
   - M1: create `data/regulatory-map.json` from the seed in `docs/playbook.md` §10; implement `lib/agents/router.ts` so the LLM maps free text to an activity key and a DETERMINISTIC lookup returns the required documents + filing destinations; wire wizard step 1 so that typing "we want to run a Phase 2 trial of a new GLP-1 in adults with type 2 diabetes" returns the trial document set, and a device sentence switches to the 510(k) branch.
   - Commit after M0 and again after M1, with clear messages.

3. Then STOP. Summarize what you built, how to run it, and exactly what I should verify before we continue. Do NOT proceed past M1 without my go-ahead. Do NOT build any document drafting, the elicitation UI, or the 510(k) document output yet.

Constraints reminder: secrets via env only (never commit keys); public data only; the LLM never decides which documents are required; ask before any architectural pivot.
```

---

## BLOCK C — Milestone follow-up prompts (paste one at a time as you checkpoint)

**After verifying M1:**
```
M1 looks good. Proceed to M2 (data clients). Build the typed ClinicalTrials.gov v2 client per the API gotchas in CLAUDE.md — generate it from the OpenAPI spec if the network allows, otherwise hand-type a minimal client. Build the openFDA client. Make one real CT.gov call for recruiting type-2-diabetes GLP-1 trials and cache the response to `data/fixtures/ctgov-t2d.json` for demo fallback. Add a tiny test route that returns 3 real comparable trials. Commit, then stop and tell me what to verify.
```

**After verifying M2:**
```
Proceed to M3 (elicitation). Derive intake checklists from the document schemas in `lib/schemas` (Protocol = SPIRIT 2025 core; CT.gov = PRS fields; ICF base). Build wizard step 2: ask only for inputs not already known, and pre-fill from the seeded GLP-1/T2D scenario. Surface eligibility-criteria suggestions pulled from the real comparable trials from M2. Commit, then stop for review.
```

**After verifying M3 — this is the core, give it room:**
```
Proceed to M4 (Drafting Engine) — this is the most important milestone, spend your care here. Implement `lib/agents/drafter.ts` to generate, section-by-section, three documents for the seeded scenario: (1) Protocol in SPIRIT 2025 structure, (2) ClinicalTrials.gov registration record, (3) Informed Consent Form. Use ANTHROPIC_MODEL_DRAFT. Every section must include `<source: NCT…>` citations to the real trials where applicable and explicit `[GAP: …]` / `[NEEDS SME REVIEW]` markers where the user must supply input or a human must review. Render the drafts cleanly in wizard step 3. Do not fabricate regulatory requirements. Commit, then stop for review.
```

**After verifying M4:**
```
Proceed to M5 and M6. M5: implement `lib/agents/reviewer.ts` to produce, per document, a required-items checklist (present / missing / needs SME review) plus a regulatory-notes panel (E6(R3) risk-based monitoring; flag 21 CFR Part 11 for the eventual e-submission). M6: persist all artifacts and a full audit log (inputs, sources, prompts, outputs, timestamps) to Supabase, and add a working `.docx` export for each draft. Commit after each. Stop for review.
```

**Final — demo prep:**
```
Proceed to M7. Wire the GLP-1 / type-2-diabetes scenario so the whole flow runs end-to-end with no manual intervention and meets the Definition of Done in CLAUDE.md. Verify the run, fix anything that breaks the happy path, then write `docs/DEMO.md`: a 90-second demo checklist (exact clicks, what to point at on screen, the scaling-to-HIPAA/Part-11 closing line) plus a note on recording a backup screen capture and relying on the cached fixture if the network is flaky. Commit.
```

---

### `.env.local.example` (Claude Code will create this; here for reference)
```
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL_FAST=claude-sonnet-4-6
ANTHROPIC_MODEL_DRAFT=claude-opus-4-8
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```
