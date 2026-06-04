# RegFiler / "Regulatory Copilot" — Hackathon Playbook

*A one-day (AI-accelerated) MVP that turns a declared business activity into the draft regulatory filings it requires — built on public life-sciences data, architected to scale to HIPAA-protected clinical data and FDA eCTD submissions.*

---

## 1. One-line pitch

> **"EDGAR for everything you have to file in life sciences."** Pick what you want to do — *start a clinical trial, qualify a new lab instrument, change a manufacturing process, bring a device to market* — and an agent tells you which filings apply, asks you only for the data it still needs, and drafts each document against its canonical structure, grounded in real precedent and the controlling guidance.

---

## 2. Problem statement (the finance analogy, made explicit)

In finance, **SEC EDGAR** gives you a standardized, searchable corpus of filings (10-K, 10-Q, 8-K) with stable, well-documented structures. Because the structure is known and thousands of real examples are public, templating and automating a 10-K is tractable.

Life sciences has *more* structure, not less — but it's **fragmented and gated**:

- To do almost anything regulated (run a trial, buy/qualify equipment, change a process, market a product) an organization must produce a **constellation of inter-dependent documents**, each with a specific mandated structure.
- The structures exist and are internationally harmonized (ICH CTD, ICH E3, ICH E6(R3), SPIRIT, FDA forms, 21 CFR templates) — but the knowledge of **(a) which documents my specific activity triggers** and **(b) what content each one needs** is locked in scattered guidance PDFs, expensive regulatory consultants, and tribal knowledge.
- There is **no "front door"** that maps an *intended activity* → *required filings* → *bootstrapped drafts*.

**The gap we close:** the activity-to-filing mapping + first-draft generation, grounded in the real public corpus and the controlling guidance, with explicit gap-flagging for human/SME review.

**Why now:** the controlling guidance just modernized (ICH E6(R3) adopted Jan 2025 / FDA Sept 2025; SPIRIT 2025) and the public corpora (ClinicalTrials.gov API v2, openFDA) are now clean REST APIs with OpenAPI specs and no auth — so an agent can actually consume them.

---

## 3. Regulatory landscape cheat-sheet (encode this as your "rulebook")

US-centric with an EU note. This is the knowledge your **Activity Router** turns into a decision map.

### Filing types by activity branch

| Activity branch | Core filings | Where filed | Governing structure / template |
|---|---|---|---|
| **Start human drug/biologic trial** | IND (Form FDA 1571), Protocol, Investigator's Brochure (IB), Informed Consent Form (ICF), IRB submission, Form FDA 1572 (investigator), Form FDA 3674 (CT.gov cert), CT.gov registration | FDA via **eCTD → ESG**; trial on **ClinicalTrials.gov (PRS)** | 21 CFR 312; ICH **E6(R3)** (GCP); **SPIRIT 2025** (protocol); ICH **E3** (CSR) |
| **Market a new drug** | NDA (Form 356h), or 505(b)(2); generics = ANDA | FDA via eCTD → ESG | ICH **CTD / eCTD** (Modules 1–5) |
| **Market a biologic** | BLA (Form 356h) | FDA via eCTD → ESG | CTD / eCTD; PHS Act §351 |
| **Bring a medical device to market** | **510(k)** (substantial equivalence to a predicate), **PMA** (Class III), **De Novo** (novel low/moderate risk, no predicate), **IDE** (device trial, 21 CFR 812) | FDA CDRH (eCopy / eSTAR) | Device guidance; QMSR |
| **New lab equipment / new factory machine / process change** | Equipment/process **validation**: IQ / OQ / PQ; **change control**; establishment registration & listing; (drugs) **DMF**; Site Master File | Internal quality system; some referenced in CMC Module 3 | **cGMP** 21 CFR 210/211 (drugs); device quality system 21 CFR 820 — now the **QMSR**, harmonized to **ISO 13485** (effective Feb 2026) |
| **Post-market safety** | Adverse event reports (MedWatch → FAERS for drugs; MDR → MAUDE for devices), PADER/PBRER, REMS, recalls, annual reports | FDA | 21 CFR safety reporting rules |

### The submission mechanics (the "where")

- **FDA:** packaged as an **eCTD** (electronic Common Technical Document, an XML-backboned folder structure) and transmitted through the **FDA Electronic Submissions Gateway (ESG)**.
- **Clinical trials:** registered (and results posted) on **ClinicalTrials.gov** via the **PRS** (Protocol Registration and Results System), required under FDAAA 801 / 42 CFR 11.
- **EU:** trials go through **CTIS** (Clinical Trials Information System, under Regulation 536/2014, which replaced EudraCT); EMA evaluation produces public **EPARs**.

---

## 4. The canonical structures to encode (your "10-K templates")

These are the artifacts your **Drafting Engine** fills. Treat each as a schema (ordered sections + required items).

1. **ICH CTD / eCTD — the master dossier architecture (ICH M4).** Five modules:
   - **Module 1** — Regional administrative info (region-specific; FDA forms, cover letters). *Not part of the harmonized CTD itself.*
   - **Module 2** — CTD Summaries: 2.3 Quality Overall Summary, 2.4 Nonclinical Overview, **2.5 Clinical Overview**, 2.6 Nonclinical Summaries, 2.7 Clinical Summary.
   - **Module 3** — Quality (CMC: drug substance, drug product, manufacturing, controls).
   - **Module 4** — Nonclinical study reports.
   - **Module 5** — Clinical study reports.
2. **ICH E3** — Structure and Content of Clinical Study Reports (the CSR template).
3. **ICH E6(R3)** — Good Clinical Practice. Current expectations: **risk-based, quality-by-design, decentralized elements, data governance**. Governs *how* trials are run and documented.
4. **SPIRIT 2025** — 34-item protocol checklist + schedule-of-enrollment/assessments diagram. Your **protocol template**. (CONSORT is the *reporting* analog; SPIRIT is the *protocol* one.)
5. **FDA form templates** — 1571 (IND), 1572 (investigator), 3674 (CT.gov cert), 356h (NDA/BLA).
6. **CDISC data standards** — CDASH (collection), SDTM (tabulation), ADaM (analysis), Define-XML. FDA requires standardized study data for submission. (Relevant to the *scale* story, not the day-1 demo.)
7. **21 CFR Part 11** — electronic records & signatures: audit trails, validation, e-signatures. This is the compliance frame for the eventual electronic submission — and the spine of your scaling pitch.

---

## 5. Public data sources to build on (the EDGAR analogs)

### ClinicalTrials.gov API v2 — *primary corpus for the demo*
- Base: `https://clinicaltrials.gov/api/v2/`  • No API key. • OpenAPI spec: `https://clinicaltrials.gov/api/oas/v2/ctg-oas-v2.yaml`
- Daily refresh (Mon–Fri); check `/api/v2/version` for `dataTimestamp`.
- Enumerated fields (status, phase, etc.) → reliable filtering.

### openFDA — *secondary corpus (device + drug structured data)*
- Base: `https://api.fda.gov/` • No key (key only raises rate limits).
- Datasets: `drug/label` (SPL), `drug/event` (FAERS), `drug/drugsfda` (approvals), `drug/ndc`, `device/510k`, `device/pma`, `device/classification`, `device/event` (MAUDE), `*/enforcement` (recalls). Now also Complete Response Letters.
- Hard cap: `skip + limit ≤ 25,000` — paginate with narrow date ranges.

### Supporting / reference
- **Drugs@FDA**, **DailyMed** (SPL labels), **Orange Book** (drugs), **Purple Book** (biologics).
- **FDA guidance database** and **ICH guideline database** (`database.ich.org`) — source PDFs for your small RAG index (E3, E6(R3), M4, relevant FDA guidances).
- **SPIRIT 2025** checklist + Explanation & Elaboration doc (BMJ/JAMA/Lancet/Nature Medicine, 2025).

---

## 6. Scope — the vertical slice (lock this hard)

**Demo one activity end-to-end: "Start a new interventional drug trial."** Depth beats breadth. Build the *router* so it visibly handles a second branch (device 510(k)) even if that branch only produces a stub — that proves generality without doubling the work.

**In scope (the demo path):**
- Activity intake → router classifies → returns required document set + jurisdiction.
- Data elicitation: structured checklist (SPIRIT items + IND 21 CFR 312.23 elements) asking only for what's missing.
- Retrieval: live CT.gov v2 calls for *real comparable trials* + small RAG over a handful of guidance PDFs.
- Draft generation for **3 documents**: (1) **Clinical Trial Protocol** (SPIRIT 2025 structure), (2) **ClinicalTrials.gov registration record** (PRS fields), (3) **Informed Consent Form** — plus a **Module 2.5 Clinical Overview / IND cover** skeleton if time allows.
- Compliance/gap pass: checks each draft against required items, lists gaps + "needs SME/legal review" flags.
- Export to `.docx` / `.pdf`.
- Audit log of every input, source, and generation step.

**Out of scope (say this out loud to judges — it's the roadmap, not a gap):**
- Real eCTD packaging / ESG transmission. Full CMC Module 3. CDISC dataset generation. Multi-jurisdiction. Real PHI. Production-grade validation. e-signatures.

**Cut lines (drop in this order if behind):**
1. Drop the IND/Module 2.5 skeleton (keep Protocol + CT.gov + ICF).
2. Drop the RAG index; rely on live CT.gov exemplars only.
3. Drop ICF; demo Protocol + CT.gov registration.
4. Drop `.docx` export; render polished Markdown/HTML in-app.

---

## 7. Architecture — the agentic pipeline

Six stages. This *is* your "AI agent figures out the documents → asks for data → drafts" loop, made concrete and demoable.

```mermaid
flowchart TD
    A[1. Activity Intake & Router] --> B[2. Requirements & Data Elicitation]
    B --> C[3. Retrieval & Grounding]
    C --> D[4. Drafting Engine]
    D --> E[5. Compliance / Gap Review]
    E --> F[6. Export + Audit Log]
    R[(Curated Regulatory Map\nSupabase tables)] --> A
    R --> B
    CT[(ClinicalTrials.gov v2)] --> C
    FDA[(openFDA)] --> C
    G[(Guidance PDF index\npgvector)] --> C
```

1. **Activity Intake & Router.** User picks from a list *or* free-types ("we want to test a new GLP-1 in adults with T2D"). An LLM classifies free text → an activity key, then a **curated decision map** (deterministic) returns the required filings + jurisdiction. **Key design choice:** don't let the model "remember the rulebook" — encode it as data so the demo is reliable and the scaling story ("expand the rulebook → cover more activities") is obvious.
2. **Requirements & Data Elicitation.** For each required doc, generate a structured intake checklist (SPIRIT items, IND elements). Ask the user only for inputs not already known. (For demo speed: ship a realistic pre-filled scenario *and* show the live elicitation UI.)
3. **Retrieval & Grounding.** (a) Load the canonical structure (schema). (b) Pull real exemplars from CT.gov / openFDA + RAG snippets from guidance PDFs — so drafts use real language and you can show "here's how 5 comparable recruiting T2D trials phrased their eligibility."
4. **Drafting Engine.** Fill each schema section-by-section from elicited data + retrieved exemplars. Every draft carries **inline source citations** and explicit **`[GAP: …]` / `[NEEDS SME REVIEW]`** markers. Output structured Markdown → render to `.docx`/`.pdf`.
5. **Compliance / Gap Review.** A reviewer pass scores each draft against its required items and emits a checklist: present / missing / needs sign-off, plus regulatory notes (E6(R3) risk-based monitoring, Part 11 for the eventual e-submission). *This is what separates you from "LLM vomits a Word doc."*
6. **Export + Audit Log.** Persist artifacts; log every input, source, prompt, and output with timestamps. This doubles as the **Part 11 audit-trail** spine for the scale story.

---

## 8. Tech stack (mapped to your stack)

- **Frontend:** Next.js + Tailwind (+ shadcn/ui). A 3-step wizard: *Pick activity → Answer checklist → Review drafts*.
- **Agents/orchestration:** Anthropic API with **tool use**. Tools: `route_activity`, `clinicaltrials_search`, `openfda_search`, `retrieve_guidance`, `render_docx`. Drive the build with **Claude Code**.
- **State / data:** **Supabase** (you've already wired the Supabase MCP) — tables for the regulatory map, intake answers, generated artifacts, audit log. Use **pgvector** for the small guidance index.
- **Retrieval:** pgvector for guidance PDFs; live REST for CT.gov / openFDA. If time-boxed, skip embeddings and do keyword + API only.
- **Doc generation:** `python-docx` (or Markdown → docx/pdf). A thin FastAPI service is fine if you'd rather keep doc-rendering in Python; otherwise Next.js API routes.
- **Deploy:** **Vercel** (you have the connector) for the Next.js app + serverless functions.

---

## 9. Build order — hour-by-hour (wall-clock, AI-accelerated)

Assume Claude Code is generating most code; the human is in the loop for **decisions, seed data, and demo prep**. "H" = wall-clock hour.

- **H0–H0.5 — Scaffold & decisions.** Next.js + Tailwind + Supabase project on Vercel. Decide the one demo scenario (e.g., Phase 2 GLP-1 in T2D). *Human picks scenario; agent scaffolds.*
- **H0.5–H1.5 — Regulatory map + Router.** Seed the `regulatory_map` table (Section 10). Build `route_activity` (LLM free-text → activity key → map lookup). Wizard step 1 working. *Agent grinds; human curates the map.*
- **H1.5–H2.5 — Data layer + live APIs.** Implement `clinicaltrials_search` and `openfda_search` (Section 11). Verify against the OpenAPI spec. Cache a few real responses locally as demo fallback (so a flaky network can't kill the demo). *Agent grinds.*
- **H2.5–H3.5 — Elicitation UI.** Generate the SPIRIT/IND intake checklists from the doc schemas (Section 12); wizard step 2; pre-fill from the scenario. *Agent grinds; human sanity-checks fields.*
- **H3.5–H5 — Drafting Engine.** The core. Section-by-section generation for Protocol → CT.gov record → ICF, with citations + gap markers. Render to Markdown in-app first, then `.docx`. *Agent grinds hard; human reviews output quality.*
- **H5–H5.5 — Compliance/Gap pass.** Reviewer prompt → required-items checklist + regulatory notes panel. *Agent grinds.*
- **H5.5–H6 — Audit log + export.** Persist artifacts + audit trail; wire `.docx`/`.pdf` download. *Agent grinds.*
- **H6–H7 — Polish + demo dry-run.** Tighten UI, seed the scenario for a clean run, rehearse the script (Section 13), record a 90-sec backup screen capture in case live fails. *Human-led.*

**Golden rule:** have a **deterministic happy-path scenario** wired end-to-end by ~H5. Everything after is polish. A demo that runs beats a demo that's ambitious.

---

## 10. Seed data — the curated regulatory map (drop-in)

A small, hand-curated map makes the router reliable and the scaling story tangible. Start with this shape:

```json
{
  "activities": [
    {
      "key": "start_drug_trial_us",
      "label": "Start a new interventional drug/biologic trial (US)",
      "jurisdiction": "US",
      "triggers": ["clinical trial", "test a drug", "first-in-human", "phase 1", "phase 2", "enroll patients"],
      "required_documents": [
        {"id": "protocol", "name": "Clinical Trial Protocol", "template": "SPIRIT_2025", "authority": "ICH E6(R3)"},
        {"id": "ctgov", "name": "ClinicalTrials.gov Registration", "template": "PRS_FIELDS", "authority": "FDAAA 801 / 42 CFR 11"},
        {"id": "icf", "name": "Informed Consent Form", "template": "ICF_BASE", "authority": "21 CFR 50 / E6(R3)"},
        {"id": "ind_cover", "name": "IND Cover + Clinical Overview (Module 2.5)", "template": "CTD_M2_5", "authority": "21 CFR 312"}
      ],
      "submit_to": ["FDA via eCTD/ESG", "ClinicalTrials.gov PRS"]
    },
    {
      "key": "market_device_510k_us",
      "label": "Bring a medical device to market via 510(k) (US)",
      "jurisdiction": "US",
      "triggers": ["new device", "510k", "substantial equivalence", "predicate device"],
      "required_documents": [
        {"id": "se_summary", "name": "510(k) Summary / Substantial Equivalence", "template": "SE_SUMMARY", "authority": "21 CFR 807"}
      ],
      "submit_to": ["FDA CDRH (eSTAR)"]
    }
  ]
}
```

Scaling = adding rows. Same engine, broader coverage. (You can store these as Supabase rows and let the router do a vector or keyword match on `triggers`.)

---

## 11. Real API calls you can paste (verify field names against the OpenAPI spec)

**ClinicalTrials.gov v2 — find comparable recruiting trials:**
```
https://clinicaltrials.gov/api/v2/studies?query.cond=type+2+diabetes&query.intr=GLP-1&filter.overallStatus=RECRUITING&fields=NCTId,BriefTitle,Condition,Phase,EligibilityCriteria,DesignPrimaryPurpose,InterventionName,PrimaryOutcomeMeasure&pageSize=10&format=json
```
**Single study (full record):**
```
https://clinicaltrials.gov/api/v2/studies/NCT04267848
```
**Version / data freshness:**
```
https://clinicaltrials.gov/api/v2/version
```
**openFDA — predicate devices for a 510(k) branch:**
```
https://api.fda.gov/device/510k.json?search=device_name:"glucose+monitor"&limit=5
```
**openFDA — a drug's approved label (SPL) for grounding:**
```
https://api.fda.gov/drug/label.json?search=openfda.generic_name:"semaglutide"&limit=3
```
> Note: v2 uses dot-notation params (`query.cond`, `query.intr`, `filter.overallStatus`) and a `fields` selector. Pull the exact piece/field names from `https://clinicaltrials.gov/api/oas/v2/ctg-oas-v2.yaml` and have Claude Code generate a typed client from it.

---

## 12. Document schemas to fill (concrete)

Encode each as an ordered list of sections; the Drafting Engine fills each from elicited data + retrieved exemplars.

**Protocol (SPIRIT 2025, abbreviated to demo-able core):**
1. Administrative (title, trial registration, sponsor, roles)
2. Introduction (background & rationale, objectives, trial design)
3. Methods — Participants/interventions/outcomes (eligibility, interventions, outcomes, timeline & sample size)
4. Methods — Assignment (allocation/randomization, blinding)
5. Methods — Data collection, management & analysis
6. Methods — Monitoring (data monitoring, harms, auditing) ← *E6(R3) risk-based*
7. Ethics & dissemination (consent, confidentiality, declarations)
+ **Schedule-of-enrollment/assessments diagram**

**ClinicalTrials.gov registration (PRS core fields):**
Brief/Official title · Conditions · Study type & phase · Primary purpose · Interventions/arms · Eligibility (criteria, sex, age) · Primary/secondary outcomes · Enrollment · Sponsor/collaborators · Status.

**Informed Consent Form (base):**
Study purpose · Procedures · Foreseeable risks · Benefits · Alternatives · Confidentiality & data use · Costs/compensation · Voluntariness & withdrawal · Contacts · Signatures.

**IND cover + Clinical Overview (CTD Module 2.5 skeleton):**
Product development rationale · Overview of biopharmaceutics/clinical pharmacology · Overview of efficacy · Overview of safety · Benefit-risk conclusions.

For each section the engine outputs draft prose + `[GAP:]` markers + `<source: NCTxxxxxxx>` citations.

---

## 13. Judge demo script (≈4–5 min, end-to-end)

**Frame (20s):** "EDGAR made financial filings tractable because the structures are public and standardized. Life-sciences filings are *more* standardized but no one maps your *activity* to your *filings* and bootstraps the drafts. We built that."

1. **Intake (30s):** Free-type *"We want to run a Phase 2 trial of a new GLP-1 in adults with type 2 diabetes."* → Router shows the required document set + where each is filed (FDA eCTD/ESG; CT.gov PRS). *Briefly type a device sentence to show the router switches branches.*
2. **Elicitation (40s):** The agent asks only for what it doesn't know (dose, endpoints, sample size). Show it *pre-populating eligibility suggestions from real recruiting T2D trials* it just pulled from CT.gov v2 live.
3. **Drafting (90s):** Generate the **Protocol** (SPIRIT structure) — scroll to show real sections, **inline citations to real NCT records**, and `[GAP]` markers. Then the **CT.gov registration** and **ICF**.
4. **Compliance pass (40s):** Show the required-items checklist (present / missing / needs SME review) and the regulatory-notes panel (E6(R3) risk-based monitoring; Part 11 flagged for the eventual e-submission).
5. **Export + audit (20s):** Download the `.docx`; show the audit log of inputs/sources/generations.
6. **The close — scalability (40s):** *"Everything you saw ran on public data. The same pipeline, pointed at a sponsor's private patient and CMC data inside a VPC with BAAs and 21 CFR Part 11 audit trails, and emitting eCTD-ready output, is the product."* → show Section 14 slide.

**Backup:** pre-record a 90-sec screen capture of the happy path; cache API responses locally so a flaky network can't sink you.

---

## 14. The scale story (this is what you said "matters") — say it explicitly

The MVP runs on public data **by design**, to prove the engine. The defensible product is the same engine inside a regulated-data perimeter. Lay out the path concretely:

- **From public corpus → private data.** The retrieval layer is source-agnostic. Swap public CT.gov/openFDA for the sponsor's **EDC / CTMS / eTMF, LIMS, and CMC systems**. The document schemas don't change.
- **HIPAA.** PHI never leaves a controlled boundary. **Business Associate Agreements (BAAs)** with any processor; **de-identification** (Safe Harbor's 18 identifiers, or Expert Determination) for anything that touches model context where full PHI isn't required; minimum-necessary access.
- **Deployment.** Single-tenant **VPC / private cloud / on-prem** (you already run local inference on the Mac Mini — this is the same instinct at enterprise scale). No data egress to shared services.
- **21 CFR Part 11.** The audit log you built on day 1 becomes the compliant **audit trail**; add **e-signatures**, **system validation (IQ/OQ/PQ of the software)**, access controls, and record integrity. Drafts are *proposals* with full provenance; a qualified human signs.
- **Submission-ready output.** Drafting Engine emits structured content that maps to **CTD Modules**, packaged as **eCTD** and transmitted via **ESG** — and study data conformed to **CDISC** (SDTM/ADaM/Define-XML).
- **Governance positioning.** It's a **drafting copilot with human-in-the-loop sign-off**, not an autonomous filer — which is exactly how regulators and quality teams expect AI to enter this workflow.

---

## 15. Risks, pitfalls, and judge Q&A prep

- **"Will the LLM hallucinate regulatory requirements?"** → The *which-documents* decision is deterministic (curated map), not model recall. The model only does free-text→activity matching and section drafting, always with citations + gap markers, always human-signed.
- **"Isn't the content just made up?"** → Drafts are grounded in real CT.gov/openFDA records and guidance text, with inline source citations; unverifiable content is flagged `[GAP]`, not invented.
- **Scope creep is the #1 failure mode.** Resist adding a second full document path or a second jurisdiction before the happy path runs end-to-end.
- **API/network fragility.** Cache demo responses; ship a fallback.
- **`.docx` rendering eats time.** It's the first cut-line — Markdown/HTML in-app is a fine demo substitute.
- **Don't overclaim compliance.** Be precise: "public-data MVP; here is the validated path to a Part-11/HIPAA deployment." Judges trust teams who name their boundaries.

---

### Appendix — key references to pull into your RAG index
- ICH **M4** (CTD organization), **E3** (CSR), **E6(R3)** (GCP) — `database.ich.org`
- **SPIRIT 2025** statement + Explanation & Elaboration (BMJ/JAMA/Lancet/Nature Medicine, 2025)
- FDA guidance: E6(R3) GCP (final, Sept 2025, docket FDA-2023-D-1955); IND content (21 CFR 312.23); 510(k) / De Novo guidances
- **ClinicalTrials.gov** API v2 docs + OpenAPI spec; **openFDA** API docs
- **21 CFR Part 11**; **HIPAA** Privacy & Security Rules (de-identification standard)
