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