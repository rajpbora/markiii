# QualForge — Hackathon Playbook (Equipment Qualification)

*A one-day (AI-accelerated) MVP that turns "we just received a new piece of equipment" into the full draft qualification document set — URS, IQ, OQ, PQ, RTM, VSR — auto-populated from the manufacturer's brochure, generated in dependency order, edited in-browser as documents, and **routed for sign-off like a DocuSign envelope** so signing one document unlocks the next. Public data today; architected for cGMP/Annex 15 deployment with company templates and 21 CFR Part 11 e-signatures and audit trails.*

> Working name: **QualForge**. Underlying engine is the same activity→filings→drafts copilot from the original plan; we've re-centered the primary activity on **equipment commissioning & qualification (C&Q)**. The router/rulebook still generalizes (other equipment, other activities such as clinical-trial filings can be additional rulebook entries) — but the entire build, schemas, demo, and kickoff target equipment qualification.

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

**Document status state machine:** `Locked` → `Active` → `In Progress` → `Awaiting Signature` → `Signed` (with `Returned` as the loop-back).

- A document becomes **Active** only when **all of its `depends_on` documents are `Signed`** (URS unlocks IQ; IQ unlocks OQ; OQ unlocks PQ; URS+IQ+OQ+PQ feed the RTM; everything upstream unlocks the VSR).
- **Signing a document is the gate.** When the responsible signer approves & signs, the document moves to `Signed` and the **next document(s) in the DAG flip from `Locked` to `Active`** — exactly like the next recipient activating after a DocuSign signature.
- Documents support **ordered sign-off routing** (Author → QA Review → Approver); for the MVP the critical path is a single **Approve & Sign** per document that advances the workflow. Multi-signer routing within a document is the same mechanic, nested.
- Every transition, edit, and signature appends to the **audit trail** (who / what / when) — the envelope history.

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

## 5. Data sources to build on

### Manufacturer brochures / datasheets — *primary source for auto-population*
The agent discovers and reads the equipment's public spec sheet, then extracts a canonical **Equipment Spec object**. For the demo anchor (Sejong, distributed in the US by **Key International**, which hosts public PDF datasheets), the extractable fields map directly to the documents:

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

> **Demo-reliability note:** brochure discovery is live, but **cache the resolved Sejong datasheet + extracted EquipmentSpec to a fixture** so a flaky network can't sink the demo. The verification gate then runs on the cached data.

---

## 6. Scope — lock this hard

**In scope (the happy path):**
- Activity + equipment intake → router returns the Core-6 set + the dependency DAG.
- **Brochure discovery & extraction** (live web search + read datasheet → `EquipmentSpec`), with follow-up questions to disambiguate model/config, and a **cached fixture fallback**.
- **SME spec-verification gate**: show extracted specs; user confirms / edits / marks-unknown before any drafting. Locked specs are the single source of truth.
- **Gap elicitation** for fields the brochure can't supply (site utilities, product recipe for PQ, acceptance criteria, environment, SOP refs).
- **Sequential generation** in dependency order: URS → IQ → OQ → PQ, with stable IDs and structured test-script tables; citations + `[GAP]`/`[NEEDS SME REVIEW]` markers.
- **DocuSign-style sequential sign-off**: all six steps visible; a document is actionable only when its prerequisites are signed; **Approve & Sign** flips a document to `Signed` and unlocks the next. (The demo's one hard gate — fields may be dummy/blank.)
- **In-app form-view editor**: documents edited in-browser as documents, with editable vs locked-from-spec vs system-generated vs signature fields; an **audit/activity feed** of edits and signatures.
- **RTM assembly** (derived) + **VSR generation** (terminal).
- **Compliance/gap review**, **audit log**, **.docx export**.

**Out of scope (the roadmap — say it to judges):** DQ content; CSV content (GAMP 5 / Annex 11); company SOP templates (swap-in later); test *execution* / e-signatures; eQMS integration; multi-equipment library; real product/PHI data; validating the tool itself for GxP use.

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

1. **Activity + Equipment Intake.** User: activity = "qualify new equipment"; equipment = type / manufacturer / (optional) model. Router → Core-6 doc set + dependency DAG (deterministic).
2. **Brochure Discovery & Extraction.** Agent web-searches the manufacturer datasheet, reads it, extracts `EquipmentSpec` with `source_refs`. Ambiguity → targeted follow-ups (which model? station count? tooling?). Cache the resolved result.
3. **SME Spec-Verification Gate.** Render extracted specs for confirm/edit/mark-unknown. **Nothing is drafted until the SME locks this.** (Your explicit "I verify" requirement.)
4. **Gap Elicitation.** Ask only for what specs + brochure can't supply (site utilities, PQ product/recipe, acceptance criteria, SOP refs).
5. **Sequential Doc Generation (Workflow Engine).** Enforce prerequisites; generate URS → IQ → OQ → PQ. Emit stable IDs; IQ/OQ/PQ as structured test scripts; every field cites `<source: brochure p.X>` or `<source: 21 CFR 211.63>`; unknowns → `[GAP]`/`[NEEDS SME REVIEW]`.
6. **RTM Assembly (derived).** Link `URS-ID` → spec ref → phase → test-case ID → status; include deferred DQ/CSV columns.
7. **VSR Generation (terminal).** Summarize activities, deviations, RTM coverage, release recommendation; depends on all upstream.
8. **Compliance Review + Audit + Export.** Per-doc required-items checklist (mapped to GAMP 5 / E2500-25 / Annex 15) + regulatory notes; full provenance audit log (inputs, sources, prompts, outputs, timestamps); `.docx` export.

**Workflow & sign-off layer (orthogonal to generation).** A state machine governs progression: each document is `Locked` until its prerequisites are `Signed`, then `Active` → editable in the **form-view editor** → `Awaiting Signature` → `Signed`, which **unlocks the next**. The signature is the gate (the DocuSign mechanic); all signatures and edits append to the audit trail. See §3 for the status model and field-editability rules, and the **Design Guidelines** for the UI and the sign→unlock motion.

---

## 8. Tech stack (mapped to your stack)

- **Frontend:** Next.js (App Router, TS) + Tailwind + shadcn/ui. Wizard: *Equipment intake → Spec verification → Gaps → Document workspace (URS→IQ→OQ→PQ→RTM→VSR with status badges)*.
- **Agents/orchestration:** Anthropic API with tool use, server-side. Tools: `route_activity`, `discover_brochure` (web search), `extract_spec`, `generate_document`, `assemble_rtm`, `review_compliance`, `render_docx`.
- **Brochure discovery:** simplest path — call the Anthropic Messages API with the **`web_search` tool enabled** so the model finds + reads the datasheet and returns structured specs; PDF text via a parser (`pdf-parse`) only if you fetch the file directly. Cache to a fixture.
- **State/data:** Supabase (Postgres + pgvector) — rulebook, equipment specs, generated docs + IDs, RTM links, audit log; pgvector for the small standards index.
- **Workflow & e-signature:** a status state machine (`lib/workflow/`) drives `Locked → Active → In Progress → Awaiting Signature → Signed` and prerequisite gating; per-document **Approve & Sign** captures signer + role + timestamp and emits the unlock event. Optional Supabase Realtime for live status across viewers.
- **Document editor:** render each generated doc into a **form-view** (document layout with inline fields) driven by a field-editability map (`editable` / `locked-from-spec` / `system-generated` / `signature`); an activity/audit feed beside it.
- **Doc export:** `docx` (TS) or a small `python-docx` helper. Markdown/HTML in-app is the day-1 fallback.
- **Design:** follow **`design-guidelines.md`** and the accompanying **HTML mock** — IBM Plex type system, restrained ink-and-paper palette, the status color language, and the sign→unlock motion.
- **Deploy:** Vercel.

Models (env-swappable): `ANTHROPIC_MODEL_FAST=claude-sonnet-4-6` (routing, extraction, compliance), `ANTHROPIC_MODEL_DRAFT=claude-opus-4-8` (document drafting).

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

Scaling = add equipment-type spec profiles + new activity rows; flip `mvp:false` nodes on as you build DQ/CSV.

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
- **Multi-equipment:** the rulebook scales to mixers, coaters, autoclaves, lyophilizers, HVAC, and water systems — each an `EquipmentSpec` profile with its own IQ/OQ/PQ test library.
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
