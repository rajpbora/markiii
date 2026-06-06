<div align="center">

# QualForge

### The Compliance-Documentation Copilot for Life Sciences

**From a source document → a signed, audit-ready validation binder — in hours, not weeks.**

QualForge ingests a piece of equipment's datasheet, extracts and SME-verifies the specs, then drafts the full qualification document set (URS · IQ · OQ · PQ · RTM · VSR) in dependency order — and routes every document for parallel, multi-approver sign-off like a DocuSign envelope, where **signing one document unlocks the next.**

Equipment qualification is the first module. The engine underneath — *deterministic rulebook + generative content + a human signature on every claim* — is built to generalize across regulated documentation: computer-system validation, process validation, and the clinical and submission lifecycle.

[**▶ Live demo**](https://markiii.vercel.app) · [Architecture](#-architecture) · [Standards](#-standards--regulatory-grounding) · [Roadmap](#-roadmap) · [Vision](#-the-long-term-vision)

<sub>Originated at the *NextGen BioAgents Hackathon 2026*.</sub>

</div>

---

> **A full equipment qualification set takes a validation engineer ~1 week of copy-paste-and-cross-reference work today.**
> QualForge turns that week into a review-and-sign session — the engineer *reviews and signs* instead of *writing from scratch*, with full citations, gap flags, and a 21 CFR Part 11 audit trail underneath.

---

## 📖 Table of Contents

- [The problem](#-the-problem)
- [What QualForge does](#-what-qualforge-does)
- [How it works](#-how-it-works) — the end-to-end flow
- [Architecture](#-architecture) — system design
  - [Component view](#component-view)
  - [The critical-path sequence](#the-critical-path-sequence)
  - [Security & compliance architecture](#security--compliance-architecture)
  - [Reliability & failure modes](#reliability--failure-modes)
  - [Provider & model strategy](#provider--model-strategy)
  - [Scaling & deployment](#scaling--deployment)
- [The Core-6 document set & the dependency DAG](#-the-core-6-document-set--the-dependency-dag)
- [The sign → unlock workflow](#-the-sign--unlock-workflow)
- [Data model](#-data-model)
- [Tech stack](#-tech-stack)
- [✅ What's working today](#-whats-working-today)
- [🛣 Roadmap](#-roadmap)
- [🔭 The long-term vision](#-the-long-term-vision)
- [Standards & regulatory grounding](#-standards--regulatory-grounding)
- [Getting started](#-getting-started)
- [Repo structure](#-repo-structure)

---

## 🎯 The problem

Every time a pharmaceutical site installs a new piece of equipment — a tablet press, a bioreactor, a lyophilizer, an autoclave — regulations (EU GMP Annex 15, 21 CFR 211, GAMP 5) require a **qualification binder** proving the machine is installed correctly, operates within spec, and performs reproducibly on the real product.

That binder is a tightly cross-referenced chain of documents:

```
User Requirements  →  Installation  →  Operational  →  Performance  →  Traceability  →  Validation
   (URS)               Qualification    Qualification    Qualification    Matrix (RTM)     Summary (VSR)
                          (IQ)             (OQ)             (PQ)
```

Today a validation engineer **authors all of it by hand** — transcribing specs out of a PDF brochure, writing hundreds of test steps with acceptance criteria, then manually building a traceability matrix that links every requirement to the test that proves it. It is slow (~1 week per machine), error-prone, and the cross-referencing is exactly the kind of mechanical work that should be automated — *but never blindly, because regulators require human accountability at every signature.*

**This shape is not unique to equipment.** The same problem — a cross-referenced, citation-bearing, signature-gated chain of regulated documents that a human is personally accountable for — recurs across the life-sciences lifecycle: computer-system validation, process and cleaning validation, supplier qualification, and the clinical-trial and submission document sets. QualForge solves it for equipment first because it is the cleanest, most self-contained wedge; the architecture is built to carry the rest.

## 💡 What QualForge does

QualForge is a **multi-equipment, multi-user, authenticated platform** that automates the *drafting* while keeping the human firmly in the *deciding* seat:

| | |
|---|---|
| 🔎 **Finds the datasheet** | Discovers the manufacturer's brochure via web search, or accepts an uploaded PDF/Markdown |
| 📋 **Extracts the specs** | Pulls structured equipment specs **with page-level citations** (`<source: brochure p.4>`) |
| 🧠 **Plans the doc set** | A requirements-planner determines the *full* set of documents this equipment type genuinely needs (per GAMP 5 / Annex 15); the Core-6 are drafted, the rest surfaced as **"Required · Coming soon"** |
| 🔒 **Gates on the SME** | Renders the specs for a subject-matter expert to confirm / edit / mark-unknown — **nothing is drafted until the spec is locked** |
| ✍️ **Drafts the binder** | Generates URS → IQ → OQ → PQ in dependency order, **grounded on structured reference guides** (`data/templates/`) — IQ/OQ/PQ as **executable test scripts**, not prose |
| 🔗 **Derives the RTM** | Assembles the traceability matrix automatically by linking emitted IDs — never authored by an LLM |
| 🖊 **Routes for signature** | Each document opens in a form-view editor and is routed to approvers; **all-must-sign → the next document unlocks** |
| 🧾 **Proves compliance** | Per-document required-items checklist, append-only audit trail, downloadable `.docx`/`.zip` binder |

### The two golden ideas

1. **Deterministic authority, generative content.** A hand-authored **rulebook** (`data/rulebook.json`) decides the **Core-6 doc set and the dependency DAG** — *which* documents are drafted and *in what order*. The LLM fills in *content*, never the order, and never invents a regulatory requirement. (A planner agent additionally proposes the *broader* required-doc set for an equipment type, but those extras are surfaced as "coming soon" — they never enter the drafted DAG.)
2. **The signature is the only gate.** Fields may be blank or dummy — the system enforces exactly one rule: a document cannot be signed out of order, and signing it is what unlocks the next. That is the DocuSign mechanic, applied to GMP qualification.

---

## 🔄 How it works

The end-to-end flow, from intake to a signed binder:

```mermaid
flowchart TD
    A([Equipment intake<br/>free-text activity]) --> B{Router + rulebook<br/>Core-6 set + DAG}
    B --> P[Requirements planner<br/>full required set · extras = 'coming soon']
    P --> C[Generate QualificationProfile<br/>per-equipment content]
    C --> D{Brochure source?}
    D -->|Discover| E[Anthropic web_search<br/>find datasheet]
    D -->|Upload| F[Parse PDF / Markdown<br/>pdf-parse]
    E --> G[Extract EquipmentSpec<br/>Nebius + citations]
    F --> G
    G --> H[/🔒 SME Spec-Verification Gate<br/>confirm · edit · mark-unknown · LOCK/]
    H --> I[Gap elicitation<br/>utilities · recipe · acceptance criteria · SOP refs]
    I --> J[[Sequential generation<br/>URS → IQ → OQ → PQ<br/>grounded on data/templates]]
    J --> K[Derive RTM<br/>link every URS-ID → test case]
    K --> L[Generate VSR<br/>terminal summary]
    L --> M{{Form-view editor<br/>+ Approve & Sign}}
    M -->|sign unlocks next| M
    M --> N[Compliance review<br/>+ audit trail]
    N --> O([Export .docx / .zip binder])

    style H fill:#2D4E78,color:#fff
    style M fill:#1f7a5c,color:#fff
    style B fill:#8a6d1f,color:#fff
```

The **blue gate** (`SME Spec-Verification`) and the **green loop** (`sign unlocks next`) are the two human-accountability checkpoints the entire product is built around.

---

## 🏗 Architecture

QualForge is a server-rendered Next.js (App Router) application backed by Supabase, with all model calls and privileged writes confined to server-only route handlers. The sections below describe the component topology, the critical-path request sequence, and the security, reliability, provider, and scaling decisions behind it.

### Component view

```mermaid
flowchart LR
    subgraph Client["🖥 Browser — Next.js App Router"]
        UI1[Dashboard<br/>equipment / projects + inbox]
        UI2[Wizard<br/>intake · verify · gaps · workspace]
        UI3[Form-View Editor<br/>+ WorkflowRail + AuditFeed]
    end

    subgraph Edge["⚙️ Next.js route handlers — server only (21 routes)"]
        MW[middleware.ts<br/>auth gate]
        R1[route-activity · generate-run · run-state]
        R2[discover / upload-brochure · extract-spec<br/>save-spec-draft · lock-spec]
        R3[generate-profile · generate-document<br/>save-gaps]
        R4[assign-approvers · sign-document<br/>awaiting-signatures]
        R5[review-compliance · export · log-edit]
    end

    subgraph Agents["🤖 lib/agents — orchestration"]
        AG[router · requirementsPlanner · profiler<br/>discoverer · brochureParser · drafter<br/>templates · rtm · reviewer · generateRun]
    end

    subgraph LLM["🧠 LLM providers"]
        NEB[(Nebius<br/>Qwen3-235B / 30B<br/>drafting · extraction<br/>profiling · planning · review)]
        ANT[(Anthropic<br/>claude-sonnet-4-6<br/>web_search ONLY)]
    end

    subgraph Data["🗄 Supabase"]
        DB[(Postgres + pgvector<br/>15 RLS tables)]
        AUTH[Auth<br/>email / password]
        STO[Storage<br/>brochures · binders]
    end

    Client --> MW --> Edge
    Edge --> Agents
    Agents --> NEB
    Agents --> ANT
    Edge --> DB
    Edge --> STO
    MW --> AUTH

    style NEB fill:#2D4E78,color:#fff
    style ANT fill:#8a6d1f,color:#fff
    style DB fill:#1f7a5c,color:#fff
```

**Layering.** The browser never touches a model or a privileged key. Pages call **21 server-only route handlers** under `app/api/`; route handlers orchestrate **`lib/agents/`** (router, requirementsPlanner, profiler, discoverer, brochureParser, drafter, templates, rtm, reviewer, plus the `generateRun` orchestrator and the `rulebook` engine); agents call the LLM clients and persist through `lib/db/`. Document rendering layout is computed in `lib/document/layout.ts`; a `lib/v2/` adapter layer bridges the current UI surface to the data model.

### The critical-path sequence

The intake → signed-binder path, showing which client and which provider each step uses:

```mermaid
sequenceDiagram
    actor Eng as Validation Engineer
    participant UI as Browser (App Router)
    participant API as Route handler (server)
    participant SYS as Supabase (system client · bypasses RLS)
    participant RLS as Supabase (per-request · RLS)
    participant NEB as Nebius (Qwen3)
    participant ANT as Anthropic (web_search)

    Eng->>UI: Enter equipment activity
    UI->>API: POST /api/generate-run
    API->>NEB: route + plan required docs + profile
    API->>SYS: persist run, profile, required set
    alt Upload
        Eng->>API: POST /api/upload-brochure (PDF/MD)
        API->>NEB: extract EquipmentSpec (+ citations)
    else Discover
        API->>ANT: web_search → datasheet
        API->>NEB: extract EquipmentSpec (+ citations)
    end
    API->>SYS: save spec draft
    Eng->>API: POST /api/lock-spec  🔒 (the gate)
    Eng->>API: POST /api/generate-document (URS→IQ→OQ→PQ)
    API->>NEB: draft, grounded on data/templates/*
    API->>SYS: persist docs + stable IDs + RTM (derived)
    loop Until all required approvers sign
        Eng->>API: POST /api/sign-document (auth-stamped)
        API->>SYS: append signature + audit row
        API-->>UI: next document Active (unlock)
    end
    Eng->>API: POST /api/export
    API->>SYS: build .docx/.zip → Storage binders
    API-->>UI: stream download
    UI->>RLS: poll /api/run-state (reads = RLS truth)
```

### Security & compliance architecture

Built to the parts of 21 CFR Part 11 and Annex 11 that a real deployment is held to:

- **Auth gate at the edge.** `middleware.ts` redirects any unauthenticated request to `/login`. The app is single-org today; the tenancy boundary is explicit so multi-org/SSO slots in without reworking the data layer.
- **Two database clients, by design.** A **per-request, RLS-respecting client** (`lib/db/supabaseServer.ts`, via `@supabase/ssr`) serves all *user reads* — a user only ever sees rows RLS lets them see. A **secret-key system client** (`lib/db/supabase.ts`) performs *programmatic writes* (workflow state, audit) and bypasses RLS. The browser client (`supabaseBrowser.ts`) holds only the publishable key.
- **Append-only ledgers.** `signatures` and `audit_log` carry SELECT + INSERT policies only — **immutable by construction**, never UPDATE/DELETE. Every edit and every signature appends a row (who · what · when).
- **Auth-stamped signatures.** A signature captures the *authenticated* Supabase user (name + role + timestamp), never free text. An on-signup trigger (`handle_new_user`) provisions a `profiles` row 1:1 with `auth.users`.
- **15 RLS-enabled tables + 2 private Storage buckets.** RLS is on across the schema; `brochures` and `binders` buckets are private. Secrets live only in `.env.local` (gitignored).

### Reliability & failure modes

- **Offline by default when keys are blank.** With `NEBIUS_API_KEY` / `ANTHROPIC_API_KEY` empty, discovery serves a cached brochure and generation serves cached fixtures (`data/fixtures/*`) — the full Sejong run completes with no network, which is what makes the demo deterministic.
- **The database is the source of truth.** Generation runs server-side and writes progress to Postgres; the client **polls `/api/run-state`** rather than trusting in-memory React state. This sidesteps the React Strict-Mode double-invoke "stuck Drafting" class of bug — UI status always reflects committed DB truth.
- **Deterministic authority can't drift.** The rulebook fixes the Core-6 set and DAG; the workflow engine (`lib/workflow/dag.ts`) enforces prerequisites. An LLM cannot reorder the binder, skip a prerequisite, or invent a required document into the drafted set.
- **Graceful degradation in grounding.** Template loading (`lib/agents/templates.ts`) returns `""` on a missing/unreadable guide, so drafting falls back to free generation rather than failing.

### Provider & model strategy

A deliberate split, env-swappable end to end:

| Task | Provider · Model |
|------|------------------|
| Drafting (high quality) | **Nebius** · `Qwen3-235B-A22B-Instruct-2507` |
| Extraction · profiling · planning · compliance review | **Nebius** · `Qwen3-30B-A3B-Instruct-2507` (fast) |
| Brochure discovery (**only**) | **Anthropic** · `claude-sonnet-4-6` — the `web_search` tool |

Every *generative* task runs on Nebius (OpenAI-compatible SDK → `lib/clients/nebius.ts`). Anthropic is retained **solely** for the `web_search` tool used to discover a datasheet when the user hasn't uploaded one (`lib/clients/anthropic.ts`). Model IDs are environment variables — never hardcoded — so a deployment can swap models without a code change.

### Scaling & deployment

- **Vercel**, git-connected — every push to `main` auto-deploys. Route handlers are stateless and run on Vercel Functions (Fluid Compute), so request concurrency scales horizontally without sticky state.
- **Supabase** provides Postgres + pgvector (a small standards index lives alongside the app data), Auth, and Storage in one managed plane.
- **Stateless by construction.** All run state lives in Postgres; nothing critical lives in process memory, which is what lets functions scale out and lets the client recover by re-polling. The seams for multi-org tenancy, SSO/SAML, and role-based approval matrices are already isolated to the auth gate and RLS policies.

---

## 📑 The Core-6 document set & the dependency DAG

The rulebook (`data/rulebook.json`) defines **8 documents** — 6 generated, 2 deferred — and the dependency graph that gates them. (The requirements-planner may additionally flag further documents a specific equipment type needs, e.g. FAT/SAT/calibration; those surface as "Required · Coming soon" and are *not* drafted.)

```mermaid
flowchart LR
    URS[URS<br/>User Requirements] --> IQ[IQ<br/>Installation]
    URS -.-> DQ[DQ<br/>Design Qual·deferred]
    DQ -.-> IQ
    IQ --> OQ[OQ<br/>Operational]
    OQ --> PQ[PQ<br/>Performance]
    URS --> RTM[RTM<br/>Traceability]
    IQ --> RTM
    OQ --> RTM
    PQ --> RTM
    CSV[CSV<br/>Comp.Sys.Val·deferred] -.-> RTM
    RTM --> VSR[VSR<br/>Validation Summary]

    style URS fill:#2D4E78,color:#fff
    style RTM fill:#1f7a5c,color:#fff
    style VSR fill:#1f7a5c,color:#fff
    style DQ stroke-dasharray: 5 5,fill:#eee,color:#888
    style CSV stroke-dasharray: 5 5,fill:#eee,color:#888
```

| Doc | What it is | Structure | Generated? |
|-----|-----------|-----------|:---:|
| **URS** | User Requirement Spec | Requirements `{ id: URS-NNN, text, category, criticality }` with citations / `[GAP]` markers | ✅ |
| **IQ** | Installation Qualification | **Executable test script** — `{ id, test_step, method, acceptance_criteria, expected_result, actual_result ▢, pass_fail ▢, performed_by ▢, date ▢ }` + deviation log + approval blocks | ✅ |
| **OQ** | Operational Qualification | Same executable test-script shape (power-up, HMI, speed range, compression, alarms, audit trail…) | ✅ |
| **PQ** | Performance Qualification | Same shape, on the real product/recipe (weight, hardness, friability, content uniformity…) | ✅ |
| **RTM** | Requirements Traceability Matrix | **Derived** — links URS-ID → spec ref → phase → test-case ID → status; reserves DQ/CSV columns | ✅ (derived) |
| **VSR** | Validation Summary Report | Terminal narrative — scope, deviations, RTM coverage, release recommendation | ✅ |
| **DQ** | Design Qualification | Modeled as a node + RTM column | ⏸ deferred |
| **CSV** | Computer System Validation | Modeled as a node + RTM column (GAMP 5 / Annex 11 branch) | ⏸ deferred |

> **Drafts are grounded, not freehand.** URS/IQ/OQ/PQ/VSR generation injects the matching reference guide from `data/templates/` (section set, minimum-body checklist, writing conventions) into the drafter prompt. **The RTM is derived, never authored** — documents emit stable IDs (`URS-001`, `OQ-014`) and the matrix is *assembled by code* (`lib/agents/rtm.ts`) that links them. The LLM never writes a traceability row.

---

## 🖊 The sign → unlock workflow

Every document is a state machine. A document becomes **Active** only when all its DAG prerequisites are **Signed**, and it flips to **Signed** only when **every** assigned approver has signed (any order). That flip is the event that unlocks the next document.

```mermaid
stateDiagram-v2
    [*] --> Locked: prereqs unsigned
    Locked --> Active: all depends_on are Signed
    Active --> InProgress: opened in editor
    InProgress --> AwaitingSignature: routed to approvers
    AwaitingSignature --> AwaitingSignature: partial signatures<br/>(some approvers signed)
    AwaitingSignature --> Signed: ALL required approvers signed
    Signed --> [*]: unlocks DAG dependents

    note right of Signed
        Auth-stamped signer + role + timestamp
        appended to immutable ledger →
        next document activates
    end note
```

- **Multi-approver, all-must-sign, parallel.** A document carries `requiredApprovers[]` + `signatures[]`. Approvals route through an **in-app inbox** (`/api/awaiting-signatures`) — no per-request emails.
- **Auth-stamped.** Signatures capture the *authenticated* Supabase user (name + role + timestamp), never free text.
- **Form-view editing.** Each document renders with four field classes: `editable` (tinted input), `locked-from-spec` (lock glyph; editing routes back to the spec gate), `system-generated` (read-only narrative), and `signature` (the Approve & Sign block). Every edit and signature appends to the audit log.

---

## 🗄 Data model

A clean ownership hierarchy — a user owns many pieces of equipment ("projects"), each carries runs, each run produces documents:

```mermaid
erDiagram
    org ||--o{ profiles : "has members"
    profiles ||--o{ equipment : "owns"
    equipment ||--o{ runs : "qualified by"
    equipment ||--o{ equipment_requirements : "full required set"
    runs ||--|| equipment_specs : "locked spec"
    runs ||--|| qualification_profiles : "content driver"
    runs ||--o{ generated_documents : "emits"
    runs ||--o{ document_approvers : "routes"
    runs ||--o{ signatures : "append-only ledger"
    runs ||--o{ audit_log : "append-only trail"
    runs ||--o{ compliance_reviews : "checklists"
    runs ||--o{ traceability_links : "RTM rows"
    runs ||--o{ emitted_ids : "stable IDs"
    runs ||--|| gap_inputs : "site inputs"
```

**15 RLS-enabled tables** + **2 private Storage buckets** (`brochures` for uploaded datasheets, `binders` for exported `.docx`/`.zip`). Append-only `signatures` and `audit_log` are immutable by RLS policy. An on-signup trigger (`handle_new_user`) auto-provisions a `profiles` row 1:1 with `auth.users`. The newest migration (`0015_equipment_requirements`) backs the planner's per-equipment required-doc set.

---

## 🧰 Tech stack

| Layer | Choice |
|-------|--------|
| **Framework** | Next.js 15.5 (App Router, TypeScript) · React 18.3 |
| **UI** | Tailwind 3.4 · shadcn/ui · lucide-react · next-themes (dark mode) · IBM Plex type · ink-and-paper design tokens |
| **Backend** | Supabase — Postgres + pgvector + Auth + Storage · `@supabase/ssr` |
| **Drafting / extraction / review / profiling / planning** | **Nebius** (OpenAI-compatible, `openai` SDK) — `Qwen3-235B-A22B` (draft) · `Qwen3-30B-A3B` (fast) |
| **Brochure discovery** | **Anthropic** `claude-sonnet-4-6` — `web_search` tool **only** |
| **Export** | `docx` (per-document `.docx`) · `jszip` (binder `.zip`) · `pdf-parse` (upload ingestion) |
| **Auth gate** | `middleware.ts` — unauthenticated → `/login`, single org |
| **Deploy** | Vercel (git-connected, auto-deploy on push) |
| **Unit / integration test** | Vitest |
| **End-to-end test** | Playwright (`workspace` + `wizard` projects) |

---

## ✅ What's working today

The seeded **Sejong rotary-tablet-press** scenario runs end-to-end, **with no manual code intervention, locally or offline from fixtures**:

- 🔐 **Auth + dashboard** — email/password, single org, multi-user, multi-equipment
- 🧭 **Deterministic router + DAG + status machine** — Core-6 set, prerequisite gating, all six states
- 🧠 **Requirements planning** — an LLM determines the *full* required-doc set per equipment type; Core-6 drafted, extras surfaced as "Required · Coming soon" (cached to `equipment_requirements`)
- 🧬 **Equipment generalization** — an LLM `QualificationProfile` supplies spec fields, gap questions, and IQ/OQ/PQ test items for **any** equipment type (the tablet press is the *example*, not the only target)
- 🔎 **Brochure discovery** (web_search) **+ upload** (PDF/Markdown parsing) → spec extraction with citations + disambiguation follow-ups
- 🔒 **SME spec-verification gate** — confirm / edit / mark-unknown / **lock**; spec drafts autosave
- 📝 **Gap elicitation** — profile-driven, seeded from the locked spec
- ⚙️ **Template-grounded sequential generation** — URS → IQ → OQ → PQ in order, grounded on `data/templates/`, stable IDs, **executable test scripts** with acceptance criteria + blank result columns, citations, `[GAP]` markers
- 🔗 **Derived RTM** + **terminal VSR**
- 🖥 **Form-view editor** — editable / locked-from-spec / system-generated / signature fields
- 🖊 **Multi-approver sign-off** — all-must-sign, in-app inbox, auth-stamped, **sign → next unlocks**
- 🧾 **Compliance review** (per-doc required-items checklist) + **append-only audit feed**
- 📦 **Export** — `.docx` per document + `.zip` binder, uploaded to Storage *and* streamed
- 🛟 **Offline reliability** — cached fixtures for the full Sejong run

---

## 🛣 Roadmap

> The platform today is a *drafting copilot with a hard human-signature gate*. The near-term roadmap completes the **equipment-qualification** module; the longer horizon carries the same engine into **adjacent regulated domains.** The architecture already reserves the seams for each step.

```mermaid
timeline
    title QualForge — trajectory
    section Now · MVP
        Core-6 generation : SME gate : Sign-unlock : Multi-equipment : Template grounding : Offline demo
    section Depth · complete the equipment module
        DQ + CSV branches : Company SOP template engine : Risk-based C&Q scoring (ASTM E2500)
    section Enterprise
        Multi-org tenancy : SSO / SAML : Role-based approval matrices : eQMS connectors (Veeva · MasterControl · TrackWise)
    section Execution
        Live test-execution capture : ValGenesis / Kneat integration : Deviation & CAPA workflows
    section Expansion · adjacent GxP domains
        Computer-system validation : Process & cleaning validation : Clinical lifecycle (protocols · CSRs · TMF) : Submission modules (CTD)
```

| Theme | Shipping next | Why it matters |
|-------|---------------|----------------|
| **Complete the qualification lifecycle** | Generate **DQ** and the **CSV / Annex 11** branch (currently nodes + reserved RTM columns) | Closes the binder for computerized & automated equipment |
| **Company SOP templates** | Swap the industry-standard reference guides for a customer's own SOP templates — the `data/templates/` grounding layer is already designed for it | Drop-in fit to each site's quality system |
| **Risk-based C&Q** | ASTM E2500-25 criticality scoring driving which tests are mandatory | Less over-testing; defensible, risk-proportionate binders |
| **Enterprise auth & tenancy** | Multi-org, SSO/SAML, granular role-based approval matrices | Real GxP deployment beyond a single org |
| **eQMS & execution integration** | Connectors to Veeva Vault, MasterControl, TrackWise; live test-execution capture (ValGenesis, Kneat) | The binder stops being a dead end and becomes part of the live quality record |
| **Standards intelligence** | Validated pgvector RAG over GAMP 5 / Annex 15 / 21 CFR; a reviewer copilot that flags gaps *across* the whole binder | The copilot reviews as well as it drafts |
| **Adjacent GxP domains** | New rulebooks + reference-guide sets for CSV, process/cleaning validation, and the clinical & submission lifecycle | One engine, many regulated document chains — the platform thesis |

---

## 🔭 The long-term vision

**One engine for every signature-gated regulated document chain in life sciences.**

QualForge's core is domain-agnostic: a **deterministic rulebook** that fixes *which* documents exist and *in what order*, **generative content** grounded on reference guides and source data, and a **human signature on every claim** with an immutable audit trail underneath. Equipment qualification is the cleanest first instance of that pattern — but the pattern itself recurs everywhere a regulator demands a cross-referenced, accountable document set:

- **Computer-system validation** (GAMP 5 / Annex 11) — the same URS → functional/design spec → IQ/OQ/PQ chain, for software and automated systems.
- **Process & cleaning validation** — protocols, runs, and summary reports linked back to critical quality attributes.
- **Clinical lifecycle** — protocols, informed-consent forms, clinical study reports, and Trial Master File documents, signature-routed under ICH E6(R3)/GCP.
- **Regulatory submissions** — assembling and cross-referencing CTD module documents with traceability to their evidence.
- **Supplier & vendor qualification** — the same gated, evidence-linked, signed dossier.

And the end-state is not a faster one-time binder — it is a **living, continuously-validated quality record**:

- A change-control event (new firmware, a relocated machine, a protocol amendment) **automatically proposes** the re-qualification work, drafts the delta documents, and routes only the affected approvals.
- The **traceability matrix is always live** — every requirement is continuously linked to its current evidence, and any break (an expired calibration, a superseded SOP) surfaces instantly.
- People shift from *authors* to *reviewers of an always-current record*, and quality leaders see **organization-wide compliance health** at a glance instead of chasing binders across shared drives.

The wedge is the equipment-qualification MVP you can run today. The vision is **the system of record for "is this thing, process, or study fit for its intended use — and who signed for it?" — answered continuously, with a human signature on every claim and an immutable audit trail under all of it.**

---

## 📐 Standards & regulatory grounding

QualForge's structures follow the standards a real validation team is held to:

| Standard | Where it shows up |
|----------|-------------------|
| **GAMP 5 (2nd Ed, 2022)** | Lifecycle model, CSV principles, documentation hierarchy |
| **ASTM E2500-25** | Risk-based commissioning & qualification, "fit for intended use" |
| **EU GMP Annex 15** | Qualification & validation scope |
| **EU GMP Annex 11** | Computerised systems (the deferred CSV branch) |
| **21 CFR 210 / 211** | cGMP — esp. **211.63** (equipment design/size/location) & **211.68** (automatic equipment) |
| **21 CFR Part 11** | Electronic records & signatures — the append-only e-signature ledger + audit trail are built to it |
| **ICH Q9(R1) / Q10** | Quality risk management & pharmaceutical quality system |
| **ICH E6(R3) / GCP** | *(Forward-looking)* the same grounding pattern for the clinical-lifecycle horizon |

> **Public data only.** The worked example uses public brochure data; no real product or PHI data is used. QualForge is a **drafting aid with mandatory human sign-off** — never an autonomous regulatory authority. That principle holds more firmly, not less, as the engine generalizes across domains.

---

## 🚀 Getting started

```bash
# 1. Install
npm install

# 2. Configure environment
cp .env.local.example .env.local
#   → fill in Supabase URL + keys (required)
#   → Nebius + Anthropic keys optional: leave blank to run fully OFFLINE from fixtures

# 3. Run
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run build        # production build
npm test             # vitest run
npm run test:e2e     # Playwright — workspace sign + export
npm run test:e2e:wizard   # Playwright — full wizard path (slow; live Nebius)
```

**Environment variables** (see `.env.local.example`):

| Variable | Required | Purpose |
|----------|:---:|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | Browser client |
| `SUPABASE_SECRET_KEY` | ✅ | System writes (bypasses RLS) |
| `NEBIUS_API_KEY` (+ `NEBIUS_MODEL_DRAFT` / `_FAST`) | ⬜ | Drafting/extraction/review/planning — blank → offline fixtures |
| `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL_FAST`) | ⬜ | `web_search` brochure discovery — blank → cached brochure |
| `E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD` / `E2E_RUN_ID` | ⬜ | Playwright E2E only |

Secrets live only in `.env.local` (gitignored) — **never commit keys.**

### Deployment

QualForge is deployed on **Vercel** (git-connected — every push to `main` auto-deploys). Production environment variables mirror `.env.local`. Live at **[markiii.vercel.app](https://markiii.vercel.app)**.

---

## 📁 Repo structure

```
middleware.ts                 # auth gate — unauthenticated → /login
app/
  (auth)/login · signup       # Supabase Auth
  dashboard/                  # equipment / projects + approval inbox
  intake → verify → gaps → workspace   # the wizard flow
  api/                        # 21 server routes (route-activity, generate-run,
                              #   discover/upload-brochure, lock-spec, generate-document,
                              #   sign-document, awaiting-signatures, export, run-state …)
lib/
  agents/                     # router · requirementsPlanner · profiler · discoverer
                              #   brochureParser · drafter · templates · rtm · reviewer
                              #   generateRun (orchestrator) · rulebook (engine)
  clients/                    # nebius (everything generative) · anthropic (web_search only)
  workflow/                   # dag · stateMachine · signing
  schemas/                    # urs · iq · oq · pq · vsr · rtm · equipmentSpec
                              #   qualificationProfile · fieldEditability · compliance · gaps …
  document/                   # layout — form-view field layout
  db/                         # supabase (system) · supabaseServer (RLS) · supabaseBrowser · queries
  auth/ · storage/ · export/  # currentUser · objects (Storage) · docx
  v2/                         # UI adapter layer
components/
  workflow/ · document/ · spec/ · gaps/ · activity/ · workspace/ · theme/ · ui/ · v2/
data/
  rulebook.json               # authoritative Core-6 doc set + dependency DAG
  templates/                  # 8 reference guides (URS/IQ/OQ/PQ/RTM/CSV/SOP/VSR) — draft grounding
  fixtures/                   # cached Sejong run for offline demo
supabase/migrations/          # 0001–0015 → 15 RLS tables + 2 buckets
docs/                         # playbook · design guidelines · UI mock
```

---

<div align="center">

**QualForge** — *from source document to signed binder.*

Deterministic rulebook · generative content · a human signature on every claim.

</div>
