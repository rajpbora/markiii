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