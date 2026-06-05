# QualForge — Hackathon Playbook (Equipment Qualification)

*A multi-equipment, multi-user, authenticated platform that turns "we just received a new piece of equipment" into the full draft qualification document set — URS, IQ, OQ, PQ, RTM, VSR — auto-populated from the manufacturer's brochure (discovered via web search OR uploaded), generated in dependency order, edited in-browser as documents, and **routed for parallel multi-approver sign-off like a DocuSign envelope** so signing one document (once all its approvers sign) unlocks the next. Public data today; architected for cGMP/Annex 15 deployment with company templates and 21 CFR Part 11 e-signatures and audit trails.*

> Working name: **QualForge**. Underlying engine is the same activity→filings→drafts copilot from the original plan; we've re-centered the primary activity on **equipment commissioning & qualification (C&Q)**. The platform is now **generic to any equipment**: an LLM-generated **QualificationProfile** supplies the per-equipment spec fields, gap questions, and IQ/OQ/PQ test items, while the deterministic **rulebook** still decides which documents and in what order. The router/rulebook also generalizes to other activities (e.g. clinical-trial filings) as additional rulebook entries. The Sejong rotary tablet press is the **worked example**, not the only supported equipment.
>
> **What ships now:** Supabase **Auth** (email/password, single org) gating the whole app; a **dashboard** where each user owns many **equipment** ("projects"); **multi-approver, all-must-sign** routing per document; brochure **upload OR web-search** ingestion into Supabase **Storage**; and an LLM stack running on **Nebius** (drafting/extraction/review/profiling) with **Anthropic kept only for `web_search`** brochure discovery.

---

## 1. One-line pitch

> **"From brochure to validation binder."** Tell it what equipment you received (e.g., a Sejong rotary tablet press), and an agent finds the spec sheet, extracts the equipment data, asks you to confirm the gaps, then drafts the whole qualification set — URS → IQ → OQ → PQ → RTM → VSR — in the right order, with every requirement traced and every test ready to execute, so your validation engineer reviews and signs instead of starting from a blank page.

---

## 2. Problem statement

Today, when a regulated manufacturing site receives a new piece of equipment, a validation/qualification engineer hand-writes a stack of inter-dependent documents — **URS, DQ, IQ, OQ, PQ, computer-systems validation, an RTM, and a VSR**. Per the team's own experience, a single equipment's draft set takes an engineer **on the order of a week**. The work is:

- **Highly structured** — each document follows a known skeleton (GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 / 21 CFR 211), with the **RTM threading every requirement to a test and a result**, and a strict **prerequisite order** (you cannot qualify operation before installation is verified).
- **Precedent- and spec-heavy** — most of the content is transcribed from the equipment's brochure/datasheet and the site's standard templates.
- **Validation-gated, not autonomous** — a qualified SME must review, approve, and execute. The bottleneck is *drafting*, not judgment.

That combination — rigid structure + data that already exists in a brochure + human sign-off at the end — is exactly where an agent compresses a week into an afternoon **without removing the human who matters**.

**The gap we close:** brochure discovery + spec extraction → verified equipment data → dependency-ordered generation of the qualification set with full traceability and gap-flagging, leaving the SME to validate rather than transcribe.

**Why this MVP is credible:** the validating expert is on the team, the ROI is legible (≈1 week → an afternoon per equipment), and the controlling standards just modernized (GAMP 5 2nd Ed; ASTM E2500-25).

---

## 3. The document set & dependency model

**MVP scope = Core 6** (DQ and CSV are modeled as deferred nodes — they appear in the workflow and the RTM has columns for them, but the MVP does not generate their content).

| Doc | Purpose | Prerequisite(s) | MVP |
|---|---|---|---|
| **URS** — User Requirement Specification | Defines what the equipment must do (needs, functions, performance, safety, compliance). The parent document. | — | ✅ generate |
| **DQ** — Design Qualification | Documents that the vendor's design meets the URS. | URS | ⏸ deferred (node + RTM column) |
| **IQ** — Installation Qualification | Verifies correct physical installation, utilities, documentation, components. | URS (and DQ when present) | ✅ generate |
| **OQ** — Operational Qualification | Verifies functionality across the full operating range, including limits. | IQ | ✅ generate |
| **PQ** — Performance Qualification | Verifies the equipment consistently makes acceptable product under production conditions. | OQ | ✅ generate |
| **CSV** — Computer System Validation | Validates the control system (PLC/HMI) per GAMP 5 / Annex 11 / Part 11. | URS | ⏸ deferred (node + RTM column) |
| **RTM** — Requirements Traceability Matrix | Links each requirement → spec → test → result for the auditor. **Derived, not authored.** | URS, IQ, OQ, PQ | ✅ assemble |
| **VSR** — Validation Summary Report | Final sign-off: summarizes activities, deviations, RTM coverage, release decision. | URS, IQ, OQ, PQ, RTM (all upstream) | ✅ generate (terminal) |

### Dependency DAG (enforced order — "boost step by step")

```mermaid
flowchart LR
    URS[URS] --> IQ[IQ]
    URS -.deferred.-> DQ[DQ]
    DQ -.-> IQ
    IQ --> OQ[OQ]
    OQ --> PQ[PQ]
    URS --> RTM[(RTM)]
    IQ --> RTM
    OQ --> RTM
    PQ --> RTM
    URS -.deferred.-> CSV[CSV]
    CSV -.-> RTM
    RTM --> VSR[VSR]
    PQ --> VSR
```

**Two non-negotiable design rules that make this validatable:**
1. **IQ/OQ/PQ are structured test protocols, not prose.** Each is a table of test cases: *test step → method/instruction → acceptance criteria → expected result → actual result (blank for execution) → pass/fail → performed-by/date*, with a deviation log and pre/post-approval blocks. This is what an SME can review and an operator can execute.
2. **The RTM is derived.** Documents emit **stable IDs** (`URS-001`, `IQ-OQ-PQ` test-case IDs like `OQ-014`). The RTM is *assembled* by linking those IDs → spec reference → qualification phase → result status. It is never free-authored.

### Workflow, sign-off & the in-browser editor (DocuSign-style)

The qualification set isn't just generated — it's **routed and signed**, like a DocuSign envelope. The pipeline is a state machine: every document is always **visible** to everyone, but only **actionable** when its turn comes.

**Document status state machine:** `Locked` → `Active` → `In Progress` → `Awaiting Signature` → `Signed` (with `Returned` as the loop-back). `Awaiting Signature` now also covers the **partially-signed** state — some, but not all, required approvers have signed.

- A document becomes **Active** only when **all of its `depends_on` documents are `Signed`** (URS unlocks IQ; IQ unlocks OQ; OQ unlocks PQ; URS+IQ+OQ+PQ feed the RTM; everything upstream unlocks the VSR).
- **Signing is the gate — and now it is multi-approver, all-must-sign.** Each document carries a set of **required approvers** (`requiredApprovers[]`) and accumulates **signatures** (`signatures[]`). The document moves to `Signed` — and the **next document(s) in the DAG flip from `Locked` to `Active`** — only once **EVERY assigned approver has signed**, in **any order**. A partial set holds the doc at `Awaiting Signature`. This is the parallel DocuSign envelope: all recipients can sign concurrently, and the next stage activates when the set completes.
- **Approvers are assigned** via `/api/assign-approvers` (an approver picker backed by `/api/users` org members) and persisted to the `document_approvers` table. Each pending approver sees the doc in their **in-app approval inbox** (`/api/awaiting-signatures`).
- **Signatures are auth-stamped.** The signer is the **authenticated user** (Supabase Auth), not free text; the captured signer name, role, and timestamp come from their `profiles` row. There are **no per-request approval emails** — only Supabase Auth emails for login/signup, plus the in-app inbox.
- Every transition, edit, and signature appends to the **audit trail** (who / what / when), keyed to the authenticated user — the envelope history.

**What the demo enforces vs. relaxes:** the **only hard gate in the demo is the signature** — you must Approve & Sign document *N* before document *N+1* becomes editable. Field completion is *not* enforced: fields may be left blank or pre-filled with dummy values so the end-to-end flow is fast to show. (Field-level "required before sign" validation is a production toggle, not a demo blocker.)

**The in-browser document editor (form-view):** documents are edited **in the web app**, never exported-edited-reimported. Opening a document renders it as the document itself — sectioned and typographic — with **inline fields** where data lives, mixing editable and locked regions by rule:

| Field class | Source | In the editor |
|---|---|---|
| `editable` | site/user data (utilities, acceptance criteria, performed-by, dates) | tinted input field, labeled, focusable |
| `locked-from-spec` | the SME-verified `EquipmentSpec` | plain text + lock glyph; changing it routes back to the spec gate (change control) |
| `system-generated` | agent-drafted narrative/boilerplate | read-only in form-view; editable only via an explicit "edit / regenerate" action |
| `signature` | the approver | prominent **Sign** block with signer name/role + timestamp on signing |

This is the DocuSign feel — a real document with tagged, role-aware fields — applied to qualification protocols: the engineer fills what's theirs, the verified spec is locked, the generated structure is stable, and the signature advances the binder.

---

## 4. Canonical structures to encode (the "templates")

Grounded in current standards; the SME tailors to site SOPs later (you chose *standard now, our templates later*).

**Governing standards:** **GAMP 5 (2nd Edition, 2022)** for the lifecycle/CSV principles; **ASTM E2500-25** for risk-based C&Q (verification + GEP, ICH Q9 QRM, "fit for intended use" — note it de-emphasizes the DQ/IQ/OQ/PQ labels, but the deliverables map); **EU GMP Annex 15** (Qualification & Validation; a revision is in progress) and **Annex 11** (Computerised Systems, for the deferred CSV branch); **21 CFR 210/211** (cGMP) and **21 CFR Part 11** (electronic records/signatures); **ICH Q9(R1)/Q10** for QRM and the quality system.

**URS sections** — 1. Purpose & scope · 2. System/equipment description · 3. Operational requirements · 4. Functional requirements (output/capacity, compression force, turret speed, tooling, AWC, HMI/recipe/data) · 5. Performance requirements · 6. Safety & EHS (guarding, interlocks, E-stop, dust containment, noise) · 7. Materials of construction (product-contact 316L SS, surface finish) · 8. Utilities & environment (electrical supply, compressed air, exhaust/HVAC) · 9. Regulatory & data integrity (cGMP, Annex 15; Part 11/Annex 11 for the control system) · 10. Documentation, spares & training · 11. Acceptance criteria. *Each requirement carries: `URS-ID`, description, category, criticality (Critical / Non-critical → drives QRM and what must be verified).*

**IQ protocol** — pre-approval · objective/scope · references (URS, PO, drawings, manuals) · system identification (make/model/serial/asset tag) · test items: (a) documentation & certs (manuals, drawings, calibration certs, materials/316L certs), (b) component & installation (turret stations, tooling/punch type, feeder, AWC sensor, dust extraction), (c) utilities (voltage/phase, compressed air, exhaust), (d) instrument calibration status, (e) installed software/firmware version, (f) safety features (guards, interlocks, E-stop) · per item: acceptance criteria / expected / actual / pass-fail / performed-by-date · deviation log · conclusion.

**OQ protocol** — prerequisite: IQ complete · test items: power-up/shutdown · HMI navigation & access roles · turret speed range (min–max RPM) · compression force across range (pre + main) · fill-depth adjustment range · AWC function & reject · alarms / interlocks / E-stop functional challenge · data capture / audit trail (partial; full coverage moves to the CSV branch) · reproducibility at setpoints · acceptance criteria / results / pass-fail · deviations · conclusion.

**PQ protocol** — prerequisite: OQ complete · objective: consistent quality under production conditions · test material (placebo/active recipe) & parameters · runs at min/target/max speed and/or 3 consecutive batches · sampling plan · tests: tablet weight & RSD, hardness, thickness, friability, disintegration, content uniformity (per product spec / USP) · acceptance criteria tied to product spec · statistical evaluation · conclusion.

**RTM (derived)** — columns: `URS-ID` · Requirement · Criticality · Design/Spec Ref · Qualification Phase (IQ/OQ/PQ) · Test-Case ID · Result/Status · Comments · *(+ deferred columns: DQ Ref, CSV Ref)*.

**VSR (terminal)** — 1. Purpose/scope · 2. System description · 3. Summary of qualification activities (URS approval; IQ/OQ/PQ execution summaries) · 4. Deviations & resolutions · 5. RTM coverage statement (all critical requirements traced & verified) · 6. Outstanding items/conditions · 7. Conclusion & recommendation for release · 8. Approvals/signatures.

---

## 4b. Generalizing to any equipment — the QualificationProfile

The canonical structures in §4 describe the *shape* of every qualification binder. What changes between a tablet press, a coater, an autoclave, and a WFI still — the spec fields, the gap questions, the IQ/OQ/PQ test items — is now produced **dynamically per equipment** by an LLM **QualificationProfile**, so the platform is no longer hardcoded to a tablet press.

**The model:** `lib/agents/profiler.ts` (`generateProfile`) emits a `QualificationProfile` (`lib/schemas/qualificationProfile.ts`):

```
QualificationProfile {
  equipment_type,        // e.g. "rotary tablet press", "fluid-bed coater", "autoclave"
  spec_fields[],         // drives the SME spec-verification grid (field name, label, unit, hint)
  gap_questions[],       // drives gap elicitation (site utilities, recipe, acceptance criteria…)
  iq_items[],            // drives the IQ test-script table
  oq_items[],            // drives the OQ test-script table
  pq_items[]             // drives the PQ test-script table
}
```

The profile **dynamically drives** three things: the SME spec grid, the gap-elicitation questions, and the IQ/OQ/PQ test-item lists. The formerly hardcoded constants (`IQ_TEST_ITEMS` / `OQ_TEST_ITEMS` / `PQ_TEST_ITEMS`, `EQUIPMENT_SPEC_FIELDS`, the tablet-specific `GAP_FIELDS`) are now **fallback defaults only**. `EquipmentSpec` (`lib/schemas/equipmentSpec.ts`) is now a **dynamic `Record` validated against the profile's `spec_fields`** rather than a fixed tablet-press shape.

Profiles are persisted to the `qualification_profiles` table and cached to `data/fixtures/sejong-grc-profile.json` so the worked example runs fully offline.

> **The golden rule is unchanged.** The **rulebook** (`data/rulebook.json`) still decides **WHICH** documents and **IN WHAT ORDER** (the Core-6 set + the dependency DAG; URS→IQ→OQ→PQ, RTM derived, VSR terminal). The profile only supplies field/question/test-item **CONTENT** — it never adds, removes, or reorders documents, and it never invents regulatory requirements. Generalization = swap the content profile; the workflow authority stays deterministic.

---

## 5. Data sources to build on

### Manufacturer brochures / datasheets — *primary source for auto-population*
The agent obtains the equipment's spec sheet two ways — **upload** (the user drops a PDF/Markdown/text datasheet, parsed by `lib/agents/brochureParser.ts` into Storage bucket `brochures`, then extracted on Nebius with **no web search**) or **discovery** (Anthropic Messages API with the `web_search` tool finds + reads the public datasheet) — then extracts a canonical **Equipment Spec object** whose fields are shaped by the active `QualificationProfile`. For the worked example (Sejong, distributed in the US by **Key International**, which hosts public PDF datasheets), the extractable fields map directly to the documents:

```
EquipmentSpec {
  manufacturer, model, series, distributor,
  stations, tooling_type,            // e.g. 15 stations, D / Euro-D
  compression_pre_kN, compression_main_kN,
  max_tablet_diameter_mm, max_tablet_thickness_mm, max_fill_depth_mm,
  max_output_tph,                    // tablets per hour
  hmi, automatic_weight_control, dust_containment, lubrication, safety_features,
  dimensions_LxWxH_mm, weight_kg,
  electrical_supply, compressed_air, exhaust,
  product_contact_material,          // e.g. 316L SS (often confirm w/ vendor)
  certifications,                     // CE, cGMP design, etc.
  source_refs[]                       // {field, brochure_url, page}
}
```

> Spec → document mapping (illustrative): `max_output_tph` → URS functional req + PQ run target; `compression_main_kN`/`compression_pre_kN` → URS + OQ range tests; `stations`/`tooling_type` → IQ component verification; `hmi`/`AWC` → URS + OQ functional tests; `electrical_supply`/`compressed_air` → IQ utility verification; `product_contact_material` → URS materials-of-construction + IQ certs (flag for vendor confirmation).

### Standards & regulatory references — *for structure + compliance notes (small RAG index)*
GAMP 5 (2nd Ed) lifecycle; ASTM E2500-25; EU GMP Annex 15 & Annex 11; 21 CFR 211 subparts (esp. 211.63 equipment design/size/location, 211.68 automatic equipment); 21 CFR Part 11; ICH Q9(R1)/Q10. Use these to (a) shape skeletons and (b) generate the per-document required-items checklist and regulatory notes.

> **Demo-reliability note:** brochure discovery is live, but **cache the resolved Sejong datasheet + extracted EquipmentSpec + generated QualificationProfile to fixtures** (`sejong-grc-spec.json`, `sejong-grc-profile.json`) so a flaky network can't sink the demo. The verification gate, gap checklist, and IQ/OQ/PQ generation then run on the cached profile + spec.

---

## 6. Scope — lock this hard

**In scope (the happy path):**
- **Auth + dashboard**: Supabase Auth (email/password, single org) gates the app; each user owns many **equipment** ("projects") and opens a run from the **dashboard**.
- Activity + equipment intake → router returns the Core-6 set + the dependency DAG (deterministic, unchanged).
- **Per-equipment QualificationProfile** generated by the profiler → drives the spec grid, gap questions, and IQ/OQ/PQ test items for **any** equipment type.
- **Brochure ingestion two ways**: **upload** a PDF/Markdown/text datasheet (→ Storage `brochures`, parsed, extracted on Nebius, no web search) OR **web-search discovery** (Anthropic `web_search`), with follow-up questions to disambiguate model/config, and a **cached fixture fallback**.
- **SME spec-verification gate**: show extracted specs (fields shaped by the profile); user confirms / edits / marks-unknown before any drafting. Locked specs are the single source of truth.
- **Gap elicitation** for fields the brochure can't supply (profile-driven questions: site utilities, product recipe for PQ, acceptance criteria, environment, SOP refs).
- **Sequential generation** in dependency order: URS → IQ → OQ → PQ, with stable IDs and structured test-script tables; citations + `[GAP]`/`[NEEDS SME REVIEW]` markers.
- **DocuSign-style multi-approver sign-off**: all six steps visible; a document is actionable only when its prerequisites are signed; assign **required approvers** per document; **Approve & Sign** is auth-stamped, and a document flips to `Signed` (unlocking the next) only once **all** its approvers have signed (any order). Pending approvals surface in an **in-app inbox**. (The demo's one hard gate — fields may be dummy/blank.)
- **In-app form-view editor**: documents edited in-browser as documents, with editable vs locked-from-spec vs system-generated vs signature fields; an **audit/activity feed** of edits and signatures, keyed to the authenticated user.
- **RTM assembly** (derived) + **VSR generation** (terminal).
- **Compliance/gap review**, **audit log**, **.docx export** (binder uploaded to Storage `binders` + streamed download).

**Out of scope (the roadmap — say it to judges):** DQ content; CSV content (GAMP 5 / Annex 11); company SOP templates (swap-in later); test *execution* / e-signatures; eQMS integration; multi-**org** tenancy (single org ships now); real product/PHI data; validating the tool itself for GxP use. *(Multi-equipment and multi-user/multi-approver are now IN scope, not deferred.)*

**Cut lines (drop in order if behind):**
1. Drop the RAG standards index → rely on encoded skeletons + the model's knowledge for compliance notes.
2. Skip live discovery → run entirely from the cached Sejong fixture (still show the verification gate).
3. Generate URS → IQ → OQ → PQ + RTM; defer VSR to a stub.
4. Drop `.docx` export → render polished in-app and download Markdown/PDF.

---

## 7. Architecture — the pipeline

```mermaid
flowchart TD
    A[1. Activity + Equipment Intake] --> B[2. Brochure Discovery & Spec Extraction]
    B --> C[3. SME Spec-Verification Gate]
    C --> D[4. Gap Elicitation]
    D --> E[5. Sequential Generation: URS -> IQ -> OQ -> PQ]
    E --> F[6. RTM Assembly + 7. VSR]
    E --> ED[In-app form-view editor: editable vs locked fields]
    F --> ED
    ED --> SG[Approve & Sign / e-signature gate]
    SG --> NX[Next document unlocks]
    NX --> ED
    F --> G[8. Compliance Review + Audit + Export]
    R[(Rulebook: doc set + dependency DAG)] --> A
    R --> SG
    W[(Web search + datasheet)] --> B
    FX[(Cached Sejong fixture)] --> B
    STD[(Standards RAG)] --> E
    AUD[(Audit trail)] --- SG
```

0. **Auth & Dashboard.** Supabase Auth gates the app (`middleware.ts`); the signed-in user lands on a **dashboard** of their **equipment** ("projects") and creates/opens a run. All downstream writes carry `equipment_id` + `created_by`.
1. **Activity + Equipment Intake.** User: activity = "qualify new equipment"; equipment = type / manufacturer / (optional) model. Router → Core-6 doc set + dependency DAG (deterministic). The **profiler** generates a `QualificationProfile` for this equipment type (cached).
2. **Brochure Discovery/Upload & Extraction.** Either the user **uploads** a datasheet (PDF/Markdown/text → Storage `brochures` → parsed → Nebius extraction, no web search) or the agent **web-searches** the manufacturer datasheet via Anthropic `web_search`. Extract `EquipmentSpec` (fields shaped by the profile) with `source_refs`. Ambiguity → targeted follow-ups (which model? station count? tooling?). Cache the resolved result.
3. **SME Spec-Verification Gate.** Render extracted specs for confirm/edit/mark-unknown. **Nothing is drafted until the SME locks this.** (Your explicit "I verify" requirement.)
4. **Gap Elicitation.** Ask only for what specs + brochure can't supply (site utilities, PQ product/recipe, acceptance criteria, SOP refs).
5. **Sequential Doc Generation (Workflow Engine).** Enforce prerequisites; generate URS → IQ → OQ → PQ. Emit stable IDs; IQ/OQ/PQ as structured test scripts; every field cites `<source: brochure p.X>` or `<source: 21 CFR 211.63>`; unknowns → `[GAP]`/`[NEEDS SME REVIEW]`.
6. **RTM Assembly (derived).** Link `URS-ID` → spec ref → phase → test-case ID → status; include deferred DQ/CSV columns.
7. **VSR Generation (terminal).** Summarize activities, deviations, RTM coverage, release recommendation; depends on all upstream.
8. **Compliance Review + Audit + Export.** Per-doc required-items checklist (mapped to GAMP 5 / E2500-25 / Annex 15) + regulatory notes; full provenance audit log (inputs, sources, prompts, outputs, timestamps); `.docx` export.

**Workflow & sign-off layer (orthogonal to generation).** A state machine governs progression: each document is `Locked` until its prerequisites are `Signed`, then `Active` → editable in the **form-view editor** → `Awaiting Signature` → `Signed`, which **unlocks the next**. Signing is the gate (the DocuSign mechanic) and is now **multi-approver, all-must-sign**: a doc flips to `Signed` only once every assigned approver has signed (any order); auth-stamped signatures and edits append to the audit trail. Pending approvals surface in the in-app inbox (`/api/awaiting-signatures`). See §3 for the status model and field-editability rules, §8b for the data model, and the **Design Guidelines** for the UI and the sign→unlock motion.

---

## 8. Tech stack (mapped to your stack)

- **Frontend:** Next.js (App Router, TS) + Tailwind + shadcn/ui. **Dashboard** (the user's equipment/projects) → Wizard: *Equipment intake → Spec verification → Gaps → Document workspace (URS→IQ→OQ→PQ→RTM→VSR with status badges)*.
- **Auth:** Supabase Auth (email/password, **single org**) via `@supabase/ssr`. `middleware.ts` gates the app (unauthenticated → `/login`); `app/(auth)/login` + `signup`. A DB trigger `handle_new_user` auto-creates a `profiles` row (full_name + role) 1:1 with `auth.users`. `lib/auth/currentUser.ts` resolves the signed-in user. Two Supabase clients: `lib/db/supabaseServer.ts` (per-request, **RLS-respecting**) for user reads, and a **secret-key** system client for writes that bypass RLS; `lib/db/supabaseBrowser.ts` for the browser.
- **LLM providers — Nebius for the work, Anthropic only for web_search.** Drafting, extraction, compliance review, and **profiling** all run on **Nebius** (`lib/clients/nebius.ts`, OpenAI-compatible SDK → `https://api.studio.nebius.com/v1/`). **Anthropic is retained ONLY for brochure discovery via the `web_search` tool** (`lib/clients/anthropic.ts`).
- **Agents/orchestration (server-side):** `route_activity`, `generate_profile` (profiler), `discover_brochure` (Anthropic web_search) / `upload_brochure` (parse uploaded file), `extract_spec`, `generate_document`, `assemble_rtm`, `review_compliance`, `render_docx`.
- **Brochure ingestion (two branches):** (a) **upload** — `/api/upload-brochure` stores a PDF (parsed with `pdf-parse`) or Markdown/text into Storage bucket `brochures`, then `lib/agents/brochureParser.ts` + Nebius extract structured specs (no web search); (b) **discover** — Anthropic Messages API with **`web_search` enabled** finds + reads the datasheet. Cache to a fixture.
- **State/data:** Supabase (Postgres + pgvector + **Auth** + **Storage**). **13 RLS-enabled tables** (org, profiles, equipment, runs, qualification_profiles, equipment specs, generated docs + IDs, RTM links, audit log, document_approvers, signatures, …) + **2 private Storage buckets** (`brochures`, `binders`); pgvector for the small standards index. RLS: authenticated org members get access; `signatures` + `audit_log` are **append-only** (SELECT+INSERT only).
- **Workflow & e-signature:** a status state machine (`lib/workflow/stateMachine.ts`) drives `Locked → Active → In Progress → Awaiting Signature → Signed` and prerequisite gating. `DocState` carries `requiredApprovers[]` + `signatures[]`; **all-must-sign** — the doc flips to `Signed` (unlocking dependents) only when every assigned approver has signed (any order); partial = `Awaiting Signature`. Per-document **Approve & Sign** captures the **authenticated** signer + role + timestamp and emits the unlock event. Pending approvals → in-app inbox. Optional Supabase Realtime for live status.
- **Document editor:** render each generated doc into a **form-view** (document layout with inline fields) driven by a field-editability map (`editable` / `locked-from-spec` / `system-generated` / `signature`); an activity/audit feed beside it.
- **Doc export & Storage:** `docx` (TS) / `python-docx` helper builds per-doc `.docx` + an "export-all" `.zip`; the export route uploads them to Storage bucket `binders` via `lib/storage/objects.ts` and records `runs.binder_path` / `generated_documents.docx_path`, **in addition to** streaming the download. Markdown/HTML in-app is the fallback.
- **Design:** follow **`design-guidelines.md`** and the accompanying **HTML mock** — IBM Plex type system, restrained ink-and-paper palette, the status color language, and the sign→unlock motion.
- **Deploy:** Vercel.

Models (env-swappable, do not hardcode):
- `NEBIUS_MODEL_DRAFT=Qwen/Qwen3-235B-A22B-Instruct-2507` — document drafting (high quality)
- `NEBIUS_MODEL_FAST=Qwen/Qwen3-30B-A3B-Instruct-2507` — routing, extraction, compliance, profiling (fast)
- `ANTHROPIC_MODEL_FAST=claude-sonnet-4-6` — `web_search` brochure discovery ONLY
- Env keys: `NEBIUS_API_KEY`, `ANTHROPIC_API_KEY` (web_search only), Supabase URL + anon + secret keys.

---

## 8b. Data model & API routes

**Data model (org → equipment → run → documents):**

```
org (single org, seeded)
 └─ profiles (1:1 auth.users; full_name + role; auto-created by handle_new_user trigger)
 └─ equipment (a "project" a user owns)
     └─ run (equipment_id + created_by; the qualification pass)
         ├─ qualification_profiles (per-equipment spec_fields / gap_questions / iq·oq·pq_items)
         ├─ equipment specs (SME-verified EquipmentSpec; dynamic Record vs the profile)
         ├─ generated_documents (URS/IQ/OQ/PQ/RTM/VSR + stable IDs + docx_path)
         ├─ document_approvers (requiredApprovers per doc)
         ├─ signatures (append-only; auth-stamped)
         ├─ rtm links (derived traceability)
         └─ audit_log (append-only; who/what/when, auth-keyed)
runs.binder_path → Storage `binders`;  uploads → Storage `brochures`
```

RLS is enabled on all 13 tables; `signatures` + `audit_log` are SELECT+INSERT only. Migrations **0006–0013** applied to the live project add Nebius support, the dynamic spec/profile, auth + RLS, Storage buckets, profiles, equipment, and document_approvers.

**API routes:**

| Route | Purpose |
|---|---|
| `/api/route-activity` | activity → Core-6 doc set + DAG (deterministic) |
| `/api/equipment` | list / create equipment (projects) |
| `/api/users` | org members for the approver picker |
| `/api/generate-profile` | profiler → `QualificationProfile` |
| `/api/discover-brochure` | Anthropic web_search → datasheet → spec |
| `/api/upload-brochure` | PDF/Markdown/text → Storage `brochures` → parse |
| `/api/extract-spec` | Nebius → `EquipmentSpec` with `source_refs` |
| `/api/generate-document` | per-doc generation; enforces prerequisites |
| `/api/assemble-rtm` | derive RTM from emitted IDs |
| `/api/assign-approvers` | set a doc's `requiredApprovers[]` |
| `/api/awaiting-signatures` | in-app approval inbox |
| `/api/sign-document` | auth-stamped sign; all-must-sign → unlock next |
| `/api/review-compliance` | required-items checklist + regulatory notes |
| `/api/export` | build + upload `.docx`/`.zip` to Storage `binders` |

All routes are auth-guarded and scoped to the user's org/equipment.

---

## 9. Build order — hour-by-hour (wall-clock, AI-accelerated)

"H" = wall-clock hour; agent (Claude Code) generates most code, human owns decisions/spec-verification/demo.

- **H0–H0.5 — Scaffold.** Next.js + Tailwind + shadcn/ui + Supabase + Vercel; `.env.local.example`; boots & typechecks. Wire the **design tokens** (IBM Plex, palette, status colors) up front so everything inherits the look.
- **H0.5–H1.5 — Rulebook + Router + DAG + status model.** Seed `data/rulebook.json` (Section 10). Router → Core-6 set + dependency graph. `workflow/dag.ts` prerequisite logic and the document **status state machine** (`Locked/Active/In Progress/Awaiting Signature/Signed`). Wizard step 1.
- **H1.5–H3 — Brochure discovery & extraction + verification gate.** `discover_brochure` (web_search) → `EquipmentSpec`; follow-up questions; **cache the Sejong fixture**; SME verification UI. *Differentiator — keep it solid.*
- **H3–H3.5 — Gap elicitation.** Derive the "what's still missing" checklist from the doc schemas; collect site/product inputs.
- **H3.5–H5 — Sequential generation engine (core).** URS → IQ → OQ → PQ with stable IDs + structured test-script tables + citations + gap markers, **emitting the field-editability map** each document needs.
- **H5–H5.5 — RTM assembly + VSR.** Derive the RTM from IDs; generate the VSR.
- **H5.5–H6.5 — Workflow, sign-off & form-view editor (demo centerpiece).** Render each doc into the **form-view editor** (editable vs locked-from-spec vs system-generated vs signature fields); the **workflow rail** showing all six steps with statuses; **Approve & Sign** per document; signing flips it to `Signed` and **activates the next with the unlock motion**; the activity/audit feed. Enforce only the signature gate (fields may be dummy/blank).
- **H6.5–H7 — Compliance review + audit + export.** Required-items checklist + notes; persist audit log; `.docx`.
- **H7–H7.5 — Polish + demo dry-run.** Seed the Sejong GRC-S scenario; rehearse the sign→unlock script; record a backup capture.

**Golden rule:** the **sign→unlock** path (open IQ in the editor → Approve & Sign → OQ activates) must run by ~H6.5; everything after is polish.

---

## 10. Seed data — the rulebook (drop-in)

```json
{
  "activities": [
    {
      "key": "qualify_equipment",
      "label": "Qualify newly received manufacturing equipment",
      "domain": "pharma_manufacturing",
      "triggers": ["new equipment", "qualification", "URS", "IQ OQ PQ", "tablet press", "validation binder"],
      "standards": ["GAMP 5 (2nd Ed)", "ASTM E2500-25", "EU GMP Annex 15", "21 CFR 211", "21 CFR Part 11"],
      "documents": [
        {"id": "urs", "name": "User Requirement Specification", "template": "URS_V1", "depends_on": [], "mvp": true},
        {"id": "dq",  "name": "Design Qualification",          "template": "DQ_V1",  "depends_on": ["urs"], "mvp": false},
        {"id": "iq",  "name": "Installation Qualification",    "template": "IQ_V1",  "depends_on": ["urs"], "mvp": true},
        {"id": "oq",  "name": "Operational Qualification",     "template": "OQ_V1",  "depends_on": ["iq"],  "mvp": true},
        {"id": "pq",  "name": "Performance Qualification",     "template": "PQ_V1",  "depends_on": ["oq"],  "mvp": true},
        {"id": "csv", "name": "Computer System Validation",    "template": "CSV_V1", "depends_on": ["urs"], "mvp": false},
        {"id": "rtm", "name": "Requirements Traceability Matrix","template": "RTM_DERIVED","depends_on": ["urs","iq","oq","pq"], "mvp": true, "derived": true},
        {"id": "vsr", "name": "Validation Summary Report",     "template": "VSR_V1", "depends_on": ["urs","iq","oq","pq","rtm"], "mvp": true, "terminal": true}
      ]
    }
  ]
}
```

Scaling = the **profiler** now generates an equipment-type `QualificationProfile` on demand (no hand-authored profiles needed), and new activity rows extend the rulebook; flip `mvp:false` nodes on as you build DQ/CSV. The rulebook remains the sole authority over the doc set + order.

---

## 11. Demo script (≈5 min, end-to-end)

**Frame (20s):** "When a pharma site gets new equipment, an engineer spends about a week hand-writing the qualification binder. We turn the brochure into the draft binder — and route it for sign-off like a DocuSign envelope, so signing one document unlocks the next."

1. **Intake (20s):** "We just received a **Sejong rotary tablet press**." → The **workflow rail** shows all six steps (URS, IQ, OQ, PQ, RTM, VSR) with statuses; only **URS is Active**, the rest **Locked** with "unlocks after…" labels (and greyed deferred DQ/CSV). Full visibility, gated action.
2. **Discovery + verification (60s):** Agent finds the Sejong/Key International datasheet, extracts specs, and **asks a disambiguating question** (which GRC model / stations / tooling?). Then the **verification gate** shows specs with **brochure citations**; edit one, mark one "confirm with vendor," lock it. *Nothing drafts until the SME approves the data.*
3. **The document, as a form (40s):** Open the generated **URS** in the **form-view editor** — a real document with **editable** fields (tinted), **locked-from-spec** values (lock glyph), and **system-generated** narrative (read-only). This is the DocuSign-style editing surface.
4. **Sign → unlock — the centerpiece (45s):** Hit **Approve & Sign** on the URS. It flips to **Signed** (green), the audit feed logs the signature, and **IQ animates from Locked → Active**. Open IQ — it's the **executable test script** (acceptance criteria + blank result columns). Sign it → **OQ unlocks**. *This is the workflow: visible to all, actionable in order, advanced by signature.*
5. **Traceability (30s):** Show the **RTM** deriving every URS requirement → test case → status. *"The page the auditor opens first."* Then the **VSR** as the terminal sign-off.
6. **Compliance + export (20s):** Required-items checklist (present / missing / needs review) + the audit log; download the `.docx` set.
7. **Close — scale (30s):** "Public brochure today; your SOP templates, your eQMS, real ordered sign-off routing, DQ/CSV, and Part 11 e-signatures next — a week of drafting compressed to an afternoon, handed to your validation engineer to sign."

**Backup:** pre-record a 90-sec happy-path capture (esp. the sign→unlock moment); run from the cached Sejong fixture if the network is flaky.

---

## 12. The scale story — say it explicitly

The MVP runs on public brochure data **by design**, to prove the engine and let your SME validate the output. The product is the same engine inside the site's quality system:

- **Templates:** swap the industry-standard skeletons for the site's **controlled SOP templates** (your "standard now, templates later") — same engine, audit-ready company-branded output.
- **Add the deferred docs:** **DQ** (design ↔ URS) and **CSV** (GAMP 5 / Annex 11 / FDA's risk-based Computer Software Assurance / Part 11) become rulebook nodes — the DAG already reserves their place and the RTM their columns.
- **Multi-equipment (shipping now):** the LLM **profiler** generates a `QualificationProfile` per equipment type — mixers, coaters, autoclaves, lyophilizers, HVAC, water systems — each yielding its own spec fields, gap questions, and IQ/OQ/PQ test items, while the rulebook keeps the doc set + order fixed. The remaining scale step is curated, company-validated profile libraries replacing on-the-fly generation for controlled use.
- **Risk-based (ASTM E2500-25 / ICH Q9):** drive *which* requirements need verification from criticality, so the generated tests focus on patient-risk-relevant items rather than everything.
- **eQMS / execution integration:** push drafts into Veeva Vault QMS / MasterControl / TrackWise; pull asset data from a CMMS (Maximo, Blue Mountain); hand structured test scripts to a validation-execution platform (ValGenesis / Kneat) for paperless execution and e-signature.
- **Data integrity & Part 11:** the provenance audit log becomes the compliant audit trail; add e-signatures, access control, ALCOA+ handling — **and validate the tool itself** for its intended GxP use (it's a drafting aid with human sign-off, never an autonomous author).

---

## 13. Risks, pitfalls & judge Q&A prep

- **"Can it hallucinate the spec or the requirements?"** → Equipment data is extracted *with brochure citations* and **locked by the SME at the verification gate** before any drafting; the *which-documents/what-order* logic is the deterministic rulebook; unknowns are flagged `[GAP]`, never invented.
- **"Is this just an LLM writing Word docs?"** → No — IQ/OQ/PQ are **structured, executable test scripts**, the **RTM is derived from stable IDs** (real traceability), and a compliance pass checks each doc against standard required-items. The human validates and executes.
- **"Would regulators accept AI-drafted qualification docs?"** → It's a *drafting aid* with mandatory human review/approval; in production the tool itself would be validated for intended use (GAMP/CSA), with full audit trail and e-signatures.
- **Scope creep** is the #1 failure: do not start DQ, CSV, templates, or a second equipment before the Sejong happy path runs end-to-end.
- **Network/discovery fragility:** cache the resolved datasheet + spec fixture; demo can run fully offline from it.
- **Don't overclaim compliance:** "public-data MVP; here's the validated path to a cGMP/Annex 15/Part 11 deployment."

---

### Appendix — references to pull into the standards index
GAMP 5 (2nd Edition, ISPE, 2022) · ASTM E2500-25 · EU GMP Annex 15 (Qualification & Validation) + Annex 11 (Computerised Systems) · 21 CFR 210/211 (esp. 211.63, 211.68) · 21 CFR Part 11 · ICH Q9(R1) (QRM), Q10 (PQS) · FDA Computer Software Assurance (risk-based CSV). Demo anchor: Sejong Pharmatech rotary press datasheets (US distributor Key International).
