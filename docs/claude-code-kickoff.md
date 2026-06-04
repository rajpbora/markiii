# Claude Code Kickoff — QualForge (Equipment Qualification)

Three pieces, in order:

1. **Save the playbook into the repo** as `docs/playbook.md` (the QualForge playbook from the previous step). Claude Code reads it for the full schemas, spec mapping, and demo script.
2. **Drop `CLAUDE.md`** (Block A) in the repo root — Claude Code auto-loads it as persistent context.
3. **Paste the kickoff prompt** (Block B) as your first Claude Code message, then advance with the follow-ups (Block C) as you checkpoint each milestone.

> The split keeps the golden rules persistent across a long session, starts the build behind a review gate, and lets you verify milestone-by-milestone.

---

## BLOCK A — `CLAUDE.md` (copy to repo root)

```markdown
# CLAUDE.md — QualForge (Equipment Qualification Copilot)

## What we're building
A one-day MVP: a pharma site receives new equipment (demo: a Sejong rotary tablet press); an agent finds the manufacturer's brochure, extracts the equipment specs, has an SME confirm the gaps, then drafts the qualification document set in dependency order. Documents are edited in-browser as documents (form-view) and **routed for sign-off like a DocuSign envelope — signing one document unlocks the next** — so a validation engineer reviews and signs instead of writing from scratch. A full set currently takes an engineer ~1 week. Public brochure data today; architected for cGMP / EU GMP Annex 15 deployment with company SOP templates and 21 CFR Part 11 e-signatures and audit trails.

Full spec: `docs/playbook.md`. Seed rulebook: `data/rulebook.json`. Demo fixture: `data/fixtures/sejong-grc-spec.json`.

## MVP scope = Core 6
Generate: URS, IQ, OQ, PQ, RTM, VSR. DEFER (model as nodes only, do not generate content): DQ, CSV — they appear in the dependency graph and the RTM reserves columns for them.

## Golden rules — do not violate
1. **Deterministic rulebook decides WHICH documents and IN WHAT ORDER.** `data/rulebook.json` holds the doc set + a dependency DAG. The workflow engine enforces prerequisites (URS before IQ; IQ before OQ; OQ before PQ; RTM derived from URS/IQ/OQ/PQ; VSR last). The LLM never decides the doc set or order, and never invents regulatory requirements.
2. **SME spec-verification gate is mandatory.** After brochure extraction, render the `EquipmentSpec` for the user to confirm / edit / mark-unknown. NOTHING is drafted until the user locks it. Locked specs are the single source of truth for every document.
3. **IQ/OQ/PQ are STRUCTURED TEST SCRIPTS, not prose.** Each test case = { id, test_step, method, acceptance_criteria, expected_result, actual_result (blank), pass_fail (blank), performed_by (blank), date (blank) }, plus a deviation log and pre/post-approval blocks. URS = requirements with { id (URS-NNN), text, category, criticality }.
4. **The RTM is DERIVED, never authored.** Documents emit stable IDs (URS-001, OQ-014, ...). The RTM is assembled by linking URS-ID -> spec ref -> qualification phase -> test-case ID -> result status. Include deferred DQ/CSV columns.
5. **Build the Sejong happy path end-to-end FIRST**, where "end-to-end" = the **sign->unlock path**: open a generated document in the form-view editor -> Approve & Sign -> the next document activates, all the way through URS->IQ->OQ->PQ->RTM->VSR. Do not start DQ/CSV content, company templates, multi-equipment, test execution, or multi-signer routing until that path runs.
6. **Every generated field carries provenance.** Citations like `<source: brochure p.X>` or `<source: 21 CFR 211.63>`; unknowns flagged `[GAP: ...]` / `[NEEDS SME REVIEW]`. Never fabricate a spec or a requirement.
7. **Cache for demo reliability.** Brochure discovery is live, but persist the resolved datasheet reference + extracted `EquipmentSpec` to `data/fixtures/` so the demo can run fully offline.
8. **Public data only.** No real product/PHI data. Secrets via env only (`.env.local`); provide `.env.local.example`; never commit keys.
9. **Commit after each milestone; typecheck and run before claiming done; ask before any architectural pivot.**
10. **Workflow is a status state machine with a signature gate.** Each document: `Locked` (prereqs unsigned) -> `Active` -> `In Progress` -> `Awaiting Signature` -> `Signed`. A doc becomes `Active` only when all `depends_on` docs are `Signed`. **Approve & Sign is the gate** — signing flips a doc to `Signed` and activates the next in the DAG (the DocuSign mechanic). All six steps are always visible; only the active one is actionable. THE DEMO ENFORCES ONLY THE SIGNATURE GATE — fields may be blank or dummy; never block signing on field completion.
11. **Documents are edited in-browser in a form-view editor** (the document rendered with inline fields), with four field classes: `editable` (tinted input), `locked-from-spec` (plain text + lock glyph; editing routes back to the spec gate), `system-generated` (read-only narrative), `signature` (the Approve & Sign block). Every edit and signature appends to the audit log (who / what / when).

## Standards the structures follow
GAMP 5 (2nd Edition, 2022); ASTM E2500-25 (risk-based C&Q); EU GMP Annex 15 (qualification & validation) + Annex 11 (computerised systems, for the deferred CSV branch); 21 CFR 210/211 (esp. 211.63, 211.68) and 21 CFR Part 11; ICH Q9(R1)/Q10. Industry-standard structures now; design schemas so company SOP templates can swap in later.

## Stack
- Next.js (App Router, TypeScript) + Tailwind + shadcn/ui, themed with the design tokens (IBM Plex type, ink-and-paper palette, status colors) from `docs/design-guidelines.md`. App shell: a **workflow rail** (six steps with status badges) + a **document workspace** that opens each doc in a **form-view editor** + an **activity/audit feed**. Clean and precise over decorated.
- Supabase (Postgres + pgvector) for rulebook, equipment specs, generated docs + IDs, RTM links, audit log; pgvector for a small standards index.
- Anthropic API (tool use), server-side only. Tools: route_activity, discover_brochure, extract_spec, generate_document, assemble_rtm, review_compliance, render_docx.
- Brochure discovery: call the Anthropic Messages API with the web_search tool enabled so the model finds + reads the datasheet and returns structured specs; use a PDF parser (pdf-parse) only if fetching the file directly.
- Workflow & e-signature: a status state machine (`lib/workflow/`) drives Locked->Active->In Progress->Awaiting Signature->Signed and prerequisite gating; per-document Approve & Sign captures signer + role + timestamp and emits the unlock event. Optional Supabase Realtime for live status.
- Document editor: render each generated doc into a form-view (document layout with inline fields) driven by a field-editability map (editable / locked-from-spec / system-generated / signature).
- Doc export: `docx` (TS) or a small python-docx helper; Markdown/HTML render is an acceptable day-1 fallback.
- Design: build to `docs/design-guidelines.md` and the accompanying HTML mock; do not improvise a different visual language.
- Deploy: Vercel.

Models (env-swappable, do not hardcode):
- ANTHROPIC_MODEL_FAST=claude-sonnet-4-6  (routing, extraction, compliance pass)
- ANTHROPIC_MODEL_DRAFT=claude-opus-4-8  (document drafting)

## Repo structure (create this)
```
/app
  /(wizard)/page.tsx                 # step 1: equipment intake
  /(wizard)/verify/page.tsx          # step 2: SME spec-verification gate
  /(wizard)/gaps/page.tsx            # step 3: gap elicitation
  /(wizard)/workspace/page.tsx       # step 4: URS/IQ/OQ/PQ/RTM/VSR with status badges
  /api/route-activity/route.ts
  /api/discover-brochure/route.ts
  /api/extract-spec/route.ts
  /api/generate-document/route.ts    # enforces prerequisites
  /api/assemble-rtm/route.ts
  /api/review-compliance/route.ts
  /api/export/route.ts
/lib
  /agents/router.ts                  # activity -> doc set + dependency DAG (deterministic)
  /agents/discoverer.ts              # web_search -> datasheet -> EquipmentSpec
  /agents/drafter.ts                 # per-doc generation w/ IDs, test-script tables, citations, gaps
  /agents/rtm.ts                     # derive RTM from emitted IDs
  /agents/reviewer.ts                # required-items checklist + regulatory notes
  /clients/anthropic.ts
  /schemas/equipmentSpec.ts
  /schemas/urs.ts  /schemas/iq.ts  /schemas/oq.ts  /schemas/pq.ts  /schemas/vsr.ts
  /schemas/fieldEditability.ts       # field class map: editable | locked-from-spec | system-generated | signature
  /workflow/dag.ts                   # prerequisite enforcement
  /workflow/stateMachine.ts          # Locked->Active->In Progress->Awaiting Signature->Signed + sign() unlock
  /db/supabase.ts  /db/queries.ts
/components
  /workflow/WorkflowRail.tsx  /workflow/StepItem.tsx  /workflow/StatusBadge.tsx
  /document/FormViewEditor.tsx  /document/DocField.tsx  /document/TestScriptTable.tsx
  /document/SignatureBlock.tsx  /document/SignatureModal.tsx
  /activity/AuditFeed.tsx
/styles/tokens.css                   # design tokens from docs/design-guidelines.md
/data
  rulebook.json                      # from docs/playbook.md §10
  /fixtures/sejong-grc-spec.json     # cached resolved datasheet + extracted spec
/supabase/migrations
/docs/playbook.md  /docs/design-guidelines.md  /docs/mock.html
.env.local.example
```

## Milestones (ordered; commit after each)
- M0 Scaffold: Next.js + TS + Tailwind + shadcn/ui + Supabase + env example; wire the design tokens (IBM Plex, palette, status colors) so everything inherits the look; boots & typechecks.
- M1 Rulebook + Router + DAG + status model: seed rulebook.json; router returns Core-6 set + dependency graph; workflow/dag.ts enforces prerequisites; workflow/stateMachine.ts defines Locked->Active->In Progress->Awaiting Signature->Signed; wizard step 1.
- M2 Brochure discovery + extraction + verification gate: discover_brochure (web_search) -> EquipmentSpec with source refs; disambiguation follow-ups; CACHE the Sejong fixture; SME verification UI (confirm/edit/mark-unknown/lock).
- M3 Gap elicitation: derive the "still missing" checklist from the doc schemas; collect site utilities, PQ product/recipe, acceptance criteria, SOP refs.
- M4 Sequential generation engine (CORE): generate URS -> IQ -> OQ -> PQ in dependency order; stable IDs; IQ/OQ/PQ as structured test-script tables; citations + gap markers; emit each document's field-editability map.
- M5 RTM assembly (derived) + VSR (terminal).
- M6 Workflow, sign-off & form-view editor (DEMO CENTERPIECE): render each doc into the form-view editor (editable / locked-from-spec / system-generated / signature fields); the WorkflowRail with all six statuses; Approve & Sign per document; signing flips it to Signed and activates the next with the unlock motion; AuditFeed of edits + signatures. Enforce only the signature gate.
- M7 Compliance review + audit log + .docx export.
- M8 Polish + seed the Sejong GRC-S scenario end-to-end (incl. running offline from the fixture); write docs/DEMO.md.

## Definition of done (demo acceptance)
For the seeded Sejong rotary-tablet-press scenario, with no manual code intervention: equipment intake -> WorkflowRail shows all six steps with statuses (only URS Active, rest Locked) -> brochure discovery with a disambiguation question -> spec-verification gate (citations, editable, lockable) -> gap checklist -> URS then IQ then OQ then PQ generated in order (IQ/OQ/PQ as executable test scripts with acceptance criteria + blank result columns, citations, gap markers) -> each doc opens in the FORM-VIEW EDITOR with editable vs locked-from-spec vs system-generated vs signature fields -> Approve & Sign on a document flips it to Signed and ACTIVATES THE NEXT (the sign->unlock path works for at least URS->IQ->OQ) -> a derived RTM linking every URS requirement to a test case + status -> a VSR -> a compliance checklist -> downloadable .docx set -> an AuditFeed logging edits + signatures. Only the signature is gated (fields may be dummy/blank). Runs locally (npm run dev) and typechecks clean; can run offline from the fixture.
```

---

## BLOCK B — Kickoff prompt (paste as your first Claude Code message)

```
You are helping me build a hackathon MVP called QualForge. Read `CLAUDE.md` and `docs/playbook.md` in full before doing anything — they contain the spec, the golden rules, the document schemas, the dependency model, the standards, the repo structure, the milestone plan, and the demo. Follow them strictly.

This is the start of the build. In order:

1. Restate, in <= 6 lines: the goal, the two most important constraints (the deterministic rulebook + dependency DAG, and the mandatory SME spec-verification gate before any drafting), and the exact file tree you will create. Then proceed.

2. Execute Milestone M0 (scaffold) and Milestone M1 (rulebook + router + dependency DAG):
   - M0: scaffold Next.js (App Router, TypeScript) + Tailwind + shadcn/ui, a Supabase client, `.env.local.example` (Anthropic key + the two model env vars + Supabase keys); confirm `npm run dev` boots and typechecks.
   - M1: create `data/rulebook.json` from `docs/playbook.md` §10; implement `lib/agents/router.ts` (free text -> activity key, then a DETERMINISTIC lookup returning the Core-6 document set), `lib/workflow/dag.ts` (prerequisite enforcement: URS->IQ->OQ->PQ; RTM derived; VSR terminal; DQ/CSV deferred nodes), and `lib/workflow/stateMachine.ts` (Locked->Active->In Progress->Awaiting Signature->Signed, with a sign() that activates dependents). Wire wizard step 1 so "we just received a Sejong rotary tablet press for our lab" returns the Core-6 set and renders the WorkflowRail with statuses (URS Active, the rest Locked, DQ/CSV greyed as deferred).
   - Commit after M0 and again after M1.

3. Then STOP. Summarize what you built, how to run it, and exactly what I should verify. Do NOT proceed past M1. Do NOT build brochure discovery, the verification gate, or any document generation yet.

Reminders: the LLM never decides the doc set/order and never invents requirements; secrets via env only; public data only; ask before any architectural pivot.
```

---

## BLOCK C — Milestone follow-up prompts (paste one at a time)

**After verifying M1 — the differentiator, give it room:**
```
M1 looks good. Proceed to M2 (brochure discovery + extraction + the SME verification gate). Implement `lib/agents/discoverer.ts` to call the Anthropic API with the web_search tool, find the Sejong rotary tablet press datasheet (US distributor Key International hosts public PDFs), and extract an `EquipmentSpec` (schema in docs/playbook.md §5) with per-field source refs. If the model/config is ambiguous, ask a disambiguation follow-up (which GRC model / station count / tooling). CACHE the resolved datasheet reference + extracted spec to `data/fixtures/sejong-grc-spec.json` so the demo can run offline. Build the verification-gate UI (wizard step 2): show each spec field with its source citation, allow confirm/edit/mark-unknown, and a Lock button — and make absolutely sure no downstream generation is possible until specs are locked. Commit, then stop for review.
```

**After verifying M2:**
```
Proceed to M3 (gap elicitation). From the URS/IQ/OQ/PQ schemas, derive a checklist of fields the brochure can't supply (site electrical supply/compressed air/exhaust, PQ product or placebo recipe + parameters, acceptance criteria tied to product spec, environment, SOP references). Build wizard step 3 to collect them, pre-filling anything already known from the locked spec. Commit, then stop for review.
```

**After verifying M3 — CORE, spend the most care here:**
```
Proceed to M4 (sequential generation engine). Use ANTHROPIC_MODEL_DRAFT. Enforce the dependency DAG: generate URS, then IQ, then OQ, then PQ — each only after its prerequisite exists. The URS must emit requirements as { id: URS-NNN, text, category, criticality }. IQ/OQ/PQ must be STRUCTURED TEST SCRIPTS: tables of { id, test_step, method, acceptance_criteria, expected_result, actual_result (blank), pass_fail (blank), performed_by (blank), date (blank) }, with a deviation log and pre/post-approval blocks — not prose. For every document also emit a FIELD-EDITABILITY MAP tagging each field editable | locked-from-spec | system-generated | signature (the M6 editor consumes this). Every field cites `<source: brochure p.X>` or the relevant `<source: 21 CFR 211.x>`; unknowns are `[GAP: ...]` / `[NEEDS SME REVIEW]`. Pull structure/compliance phrasing from the standards in CLAUDE.md; never invent a requirement. Store all four (a basic read-only preview is fine for now — the form-view editor is M6). Commit, then stop for review.
```

**After verifying M4:**
```
Proceed to M5. Implement `lib/agents/rtm.ts` to DERIVE the RTM (do not author it): link each URS-NNN -> design/spec ref -> qualification phase (IQ/OQ/PQ) -> test-case ID -> result status, with extra columns reserved for the deferred DQ and CSV. Then generate the VSR (terminal): scope, summary of URS/IQ/OQ/PQ activities, deviations & resolutions, an RTM coverage statement (all critical requirements traced), outstanding items, release recommendation, approval block. Commit after each. Stop for review.
```

**After verifying M5 — the demo centerpiece, build to the design guide:**
```
Proceed to M6 (workflow, sign-off & form-view editor). Build to docs/design-guidelines.md and docs/mock.html — match the type system, palette, status colors, and the sign->unlock motion. Implement:
- WorkflowRail (components/workflow): all six steps with StatusBadge states (Locked / Active / In Progress / Awaiting Signature / Signed); Locked steps show "unlocks after <prev>"; DQ/CSV greyed as deferred.
- FormViewEditor (components/document): open the active document rendered AS the document, with DocField variants driven by the field-editability map — editable (tinted input), locked-from-spec (plain text + lock glyph), system-generated (read-only), signature (the SignatureBlock). Render IQ/OQ/PQ via TestScriptTable.
- SignatureModal + Approve & Sign: signing sets the document to Signed, records signer + role + timestamp, and via workflow/stateMachine.ts ACTIVATES the next document(s) with the unlock motion.
- AuditFeed (components/activity): live log of edits + signatures.
Enforce ONLY the signature gate — fields may be blank/dummy; never block signing on field completion. Make sure the sign->unlock path works for URS->IQ->OQ. Commit, then stop for review.
```

**After verifying M6:**
```
Proceed to M7. Implement `lib/agents/reviewer.ts` to produce, per document, a required-items checklist (present / missing / needs SME review) mapped to GAMP 5 / ASTM E2500-25 / Annex 15 expectations, plus a short regulatory-notes panel (flag 21 CFR Part 11 for the deferred control-system/CSV work). Persist all artifacts, emitted IDs, RTM links, signatures, and a full audit log (inputs, sources, prompts, outputs, timestamps) to Supabase. Add working .docx export for each document. Commit, then stop for review.
```

**Final — demo prep:**
```
Proceed to M8. Wire the Sejong GRC-S rotary-tablet-press scenario so the whole flow runs end-to-end with no manual intervention and meets the Definition of Done in CLAUDE.md, including running offline from data/fixtures/sejong-grc-spec.json. Verify the run and fix anything that breaks the sign->unlock path or the prerequisite gating. Then write docs/DEMO.md: a 90-second demo checklist (exact clicks; what to point at — the WorkflowRail statuses, the disambiguation question, the spec citations at the verification gate, the form-view editor's editable-vs-locked fields, and the centerpiece: Approve & Sign on URS -> IQ unlocks -> sign IQ -> OQ unlocks; then the live-derived RTM; the scale-to-cGMP/Part-11 closing line) plus a note on recording a backup screen capture. Commit.
```

---

### `.env.local.example` (for reference)
```
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL_FAST=claude-sonnet-4-6
ANTHROPIC_MODEL_DRAFT=claude-opus-4-8
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```
