<div align="center">

# QualForge

### The Equipment Qualification Copilot for Pharma

**From manufacturer brochure → signed validation binder — in hours, not weeks.**

QualForge ingests a piece of equipment's datasheet, extracts and SME-verifies the specs, then drafts the full qualification document set (URS · IQ · OQ · PQ · RTM · VSR) in dependency order — and routes every document for parallel, multi-approver sign-off like a DocuSign envelope, where **signing one document unlocks the next.**

[**▶ Live demo**](https://markiii.vercel.app) · [Standards](#-standards--regulatory-grounding) · [Architecture](#-architecture) · [Roadmap](#-roadmap--the-next-12-months) · [Vision](#-the-long-term-vision)

`NextGen BioAgents Hackathon 2026`

</div>

---

> **A full equipment qualification set takes a validation engineer ~1 week of copy-paste-and-cross-reference work today.**
> QualForge turns that week into a review-and-sign session — the engineer *reviews and signs* instead of *writing from scratch*, with full citations, gap flags, and a 21 CFR Part 11 audit trail underneath.

---

## 📖 Table of Contents

- [The problem](#-the-problem)
- [What QualForge does](#-what-qualforge-does)
- [How it works](#-how-it-works) — the end-to-end flow
- [Architecture](#-architecture)
- [The Core-6 document set & the dependency DAG](#-the-core-6-document-set--the-dependency-dag)
- [The sign → unlock workflow](#-the-sign--unlock-workflow)
- [Data model](#-data-model)
- [Tech stack](#-tech-stack)
- [✅ What's working today](#-whats-working-today)
- [🛣 Roadmap — the next 12 months](#-roadmap--the-next-12-months)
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

## 💡 What QualForge does

QualForge is a **multi-equipment, multi-user, authenticated platform** that automates the *drafting* while keeping the human firmly in the *deciding* seat:

| | |
|---|---|
| 🔎 **Finds the datasheet** | Discovers the manufacturer's brochure via web search, or accepts an uploaded PDF/Markdown |
| 📋 **Extracts the specs** | Pulls structured equipment specs **with page-level citations** (`<source: brochure p.4>`) |
| 🔒 **Gates on the SME** | Renders the specs for a subject-matter expert to confirm / edit / mark-unknown — **nothing is drafted until the spec is locked** |
| ✍️ **Drafts the binder** | Generates URS → IQ → OQ → PQ in dependency order — IQ/OQ/PQ as **executable test scripts**, not prose |
| 🔗 **Derives the RTM** | Assembles the traceability matrix automatically by linking emitted IDs — never authored by an LLM |
| 🖊 **Routes for signature** | Each document opens in a form-view editor and is routed to approvers; **all-must-sign → the next document unlocks** |
| 🧾 **Proves compliance** | Per-document required-items checklist, append-only audit trail, downloadable `.docx`/`.zip` binder |

### The two golden ideas

1. **Deterministic authority, generative content.** A hand-authored **rulebook** decides *which* documents are produced and *in what order* (the dependency DAG). The LLM only fills in *content*. The model never invents a regulatory requirement or reorders the workflow.
2. **The signature is the only gate.** Fields may be blank or dummy — the demo enforces exactly one rule: a document cannot be signed out of order, and signing it is what unlocks the next. That is the DocuSign mechanic, applied to GMP qualification.

---

## 🔄 How it works

The end-to-end flow, from intake to a signed binder:

```mermaid
flowchart TD
    A([Equipment intake<br/>free-text activity]) --> B{Router<br/>deterministic}
    B -->|Core-6 doc set + DAG| C[Generate QualificationProfile<br/>per-equipment content]
    C --> D{Brochure source?}
    D -->|Discover| E[Anthropic web_search<br/>find datasheet]
    D -->|Upload| F[Parse PDF / Markdown<br/>pdf-parse]
    E --> G[Extract EquipmentSpec<br/>Nebius + citations]
    F --> G
    G --> H[/🔒 SME Spec-Verification Gate<br/>confirm · edit · mark-unknown · LOCK/]
    H --> I[Gap elicitation<br/>utilities · recipe · acceptance criteria · SOP refs]
    I --> J[[Sequential generation<br/>URS → IQ → OQ → PQ]]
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

```mermaid
flowchart LR
    subgraph Client["🖥 Browser — Next.js App Router"]
        UI1[Dashboard<br/>equipment / projects]
        UI2[Wizard<br/>intake · verify · gaps · workspace]
        UI3[Form-View Editor<br/>+ WorkflowRail + AuditFeed]
    end

    subgraph Edge["⚙️ Next.js API routes — server only"]
        MW[middleware.ts<br/>auth gate]
        R1[route-activity · generate-run]
        R2[discover / upload-brochure · extract-spec]
        R3[generate-document · assemble-rtm]
        R4[assign-approvers · sign-document<br/>awaiting-signatures]
        R5[review-compliance · export]
    end

    subgraph Agents["🤖 lib/agents — orchestration"]
        AG[router · profiler · discoverer<br/>drafter · rtm · reviewer]
    end

    subgraph LLM["🧠 LLM providers"]
        NEB[(Nebius<br/>Qwen3-235B / 30B<br/>drafting · extraction<br/>profiling · review)]
        ANT[(Anthropic<br/>claude-sonnet-4-6<br/>web_search ONLY)]
    end

    subgraph Data["🗄 Supabase"]
        DB[(Postgres + pgvector<br/>13 RLS tables)]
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

**Provider split (deliberate):** every generative task — drafting, spec extraction, compliance review, equipment profiling — runs on **Nebius** (OpenAI-compatible, Qwen3 models). **Anthropic is kept solely for the `web_search` tool** that discovers brochures. Both are env-swappable; with keys blank, the app runs **fully offline from cached fixtures** for demo reliability.

**Two database clients:** a secret-key system client does programmatic writes (bypasses RLS); a per-request, RLS-respecting client serves all user reads. Signatures and the audit log are **append-only** (SELECT + INSERT only) — immutable by construction, as Part 11 requires.

---

## 📑 The Core-6 document set & the dependency DAG

The rulebook (`data/rulebook.json`) defines **8 documents** — 6 generated, 2 deferred — and the dependency graph that gates them:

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

> **The RTM is derived, never authored.** Documents emit stable IDs (`URS-001`, `OQ-014`); the matrix is *assembled by code* that links them. The LLM never writes a traceability row.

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

**13 RLS-enabled tables** + **2 private Storage buckets** (`brochures` for uploaded datasheets, `binders` for exported `.docx`/`.zip`). Append-only `signatures` and `audit_log` are immutable by RLS policy. An on-signup trigger (`handle_new_user`) auto-provisions a `profiles` row 1:1 with `auth.users`.

---

## 🧰 Tech stack

| Layer | Choice |
|-------|--------|
| **Framework** | Next.js 15.5 (App Router, TypeScript) · React 18.3 |
| **UI** | Tailwind 3.4 · shadcn/ui · lucide-react · IBM Plex type · ink-and-paper design tokens |
| **Backend** | Supabase — Postgres + pgvector + Auth + Storage · `@supabase/ssr` |
| **Drafting / extraction / review / profiling** | **Nebius** (OpenAI-compatible) — `Qwen3-235B-A22B` (draft) · `Qwen3-30B-A3B` (fast) |
| **Brochure discovery** | **Anthropic** `claude-sonnet-4-6` — `web_search` tool **only** |
| **Export** | `docx` (per-document `.docx`) · `jszip` (binder `.zip`) · `pdf-parse` (upload ingestion) |
| **Auth gate** | `middleware.ts` — unauthenticated → `/login`, single org |
| **Deploy** | Vercel (git-connected, auto-deploy on push) |
| **Test** | Vitest |

---

## ✅ What's working today

The seeded **Sejong rotary-tablet-press** scenario runs end-to-end, **with no manual code intervention, locally or offline from fixtures**:

- 🔐 **Auth + dashboard** — email/password, single org, multi-user, multi-equipment
- 🧭 **Deterministic router + DAG + status machine** — Core-6 set, prerequisite gating, all six states
- 🧬 **Equipment generalization** — an LLM `QualificationProfile` supplies spec fields, gap questions, and IQ/OQ/PQ test items for **any** equipment type (the tablet press is the *example*, not the only target)
- 🔎 **Brochure discovery** (web_search) **+ upload** (PDF/Markdown parsing) → spec extraction with citations + disambiguation follow-ups
- 🔒 **SME spec-verification gate** — confirm / edit / mark-unknown / **lock**
- 📝 **Gap elicitation** — profile-driven, seeded from the locked spec
- ⚙️ **Sequential generation** — URS → IQ → OQ → PQ in order, stable IDs, **executable test scripts** with acceptance criteria + blank result columns, citations, `[GAP]` markers
- 🔗 **Derived RTM** + **terminal VSR**
- 🖥 **Form-view editor** — editable / locked-from-spec / system-generated / signature fields
- 🖊 **Multi-approver sign-off** — all-must-sign, in-app inbox, auth-stamped, **sign → next unlocks**
- 🧾 **Compliance review** (per-doc required-items checklist) + **append-only audit feed**
- 📦 **Export** — `.docx` per document + `.zip` binder, uploaded to Storage *and* streamed
- 🛟 **Offline reliability** — cached fixtures for the full Sejong run

---

## 🛣 Roadmap — the next 12 months

> The platform today is a *drafting copilot with a hard human-signature gate*. Here is where it goes — and the architecture already reserves the seams for each step.

```mermaid
timeline
    title QualForge — 12-month trajectory
    section Now · Hackathon MVP
        Core-6 generation : SME gate : Sign-unlock : Multi-equipment : Offline demo
    section Q1 · Depth
        DQ + CSV branches : Company SOP template engine : Risk-based C&Q scoring (ASTM E2500)
    section Q2 · Enterprise
        Multi-org tenancy : SSO / SAML : Role-based approval matrices : eQMS connectors (Veeva · MasterControl · TrackWise)
    section Q3 · Execution
        Live test-execution capture : ValGenesis / Kneat integration : Deviation & CAPA workflows : Electronic batch linkage
    section Q4 · Intelligence
        Validated standards RAG : Auto gap-detection across the binder : Reviewer copilot : Periodic-review & requalification scheduling
```

| Theme | Shipping next | Why it matters |
|-------|---------------|----------------|
| **Complete the qualification lifecycle** | Generate **DQ** and the **CSV / Annex 11** branch (currently nodes + reserved RTM columns) | Closes the binder for computerized & automated equipment |
| **Company SOP templates** | Swap industry-standard structures for a customer's own SOP templates — schemas are already designed for it | Drop-in fit to each site's quality system |
| **Risk-based C&Q** | ASTM E2500-25 criticality scoring driving which tests are mandatory | Less over-testing; defensible, risk-proportionate binders |
| **Enterprise auth & tenancy** | Multi-org, SSO/SAML, granular role-based approval matrices | Real GxP deployment beyond a single org |
| **eQMS & execution integration** | Connectors to Veeva Vault, MasterControl, TrackWise; live test-execution capture (ValGenesis, Kneat) | The binder stops being a dead end and becomes part of the live quality record |
| **Standards intelligence** | Validated pgvector RAG over GAMP 5 / Annex 15 / 21 CFR; a reviewer copilot that flags gaps *across* the whole binder | The copilot reviews as well as it drafts |
| **Lifecycle automation** | Periodic-review reminders, requalification scheduling, change-control-triggered re-drafts | Qualification becomes continuous, not a one-time event |

---

## 🔭 The long-term vision

**A living, continuously-validated quality record for every machine in a plant.**

Today, qualification is a one-time, document-heavy event that decays the moment the equipment changes. QualForge's end-state is different: a system where every piece of equipment carries a **self-maintaining qualification state** —

- A change-control event (new firmware, a relocated machine, a new product) **automatically proposes** the re-qualification work, drafts the delta documents, and routes only the affected approvals.
- The **traceability matrix is always live** — every requirement is continuously linked to its current evidence, and any break (an expired calibration, a superseded SOP) surfaces instantly.
- Validation engineers shift from *authors* to *reviewers of an always-current binder*, and quality leaders see **plant-wide qualification health** at a glance instead of chasing binders across shared drives.
- The same deterministic-rulebook-plus-generative-content engine generalizes from tablet presses to **any GxP-regulated asset** — fill lines, bioreactors, HVAC, water systems, lab instruments, and the computerized systems that run them.

The wedge is the hackathon MVP you can run today. The vision is **the system of record for "is this equipment fit for its intended use?" — answered continuously, with a human signature on every claim and an immutable audit trail under all of it.**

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

> **Public data only.** The worked example uses public brochure data; no real product or PHI data is used. QualForge is a **drafting aid with mandatory human sign-off** — never an autonomous regulatory authority.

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
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build      # production build
npm test           # vitest
```

**Environment variables** (see `.env.local.example`):

| Variable | Required | Purpose |
|----------|:---:|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | ✅ | Browser client |
| `SUPABASE_SECRET_KEY` | ✅ | System writes (bypasses RLS) |
| `NEBIUS_API_KEY` (+ `NEBIUS_MODEL_DRAFT` / `_FAST`) | ⬜ | Drafting/extraction/review — blank → offline fixtures |
| `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL_FAST`) | ⬜ | `web_search` brochure discovery — blank → cached brochure |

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
  (wizard)/                   # intake → verify → gaps → workspace
  api/                        # 19 server routes (route-activity, generate-*,
                              #   discover/upload-brochure, sign-document, export …)
lib/
  agents/                     # router · profiler · discoverer · brochureParser
                              #   drafter · rtm · reviewer · generateRun
  clients/                    # nebius (everything) · anthropic (web_search only)
  workflow/                   # dag · stateMachine · signing
  schemas/                    # urs · iq · oq · pq · vsr · rtm · equipmentSpec
                              #   qualificationProfile · fieldEditability · compliance
  db/                         # supabase (system) · supabaseServer (RLS) · queries
  auth/ · storage/ · export/
components/
  workflow/ · document/ · spec/ · gaps/ · activity/ · workspace/ · ui/
data/
  rulebook.json               # authoritative doc set + dependency DAG
  fixtures/                   # cached Sejong run for offline demo
supabase/migrations/          # 0001–0014 → 13 RLS tables + 2 buckets
docs/                         # playbook · design guidelines · UI mock
```

---

<div align="center">

**QualForge** — *from brochure to signed binder.*

Built for the NextGen BioAgents Hackathon 2026 · deterministic rulebook · generative content · a human signature on every claim.

</div>
