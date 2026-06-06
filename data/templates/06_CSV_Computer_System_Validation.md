# Computer System Validation (CSV) — Template & Authoring Guide

**Document type:** Validation plan + lifecycle deliverable set (and the framework that governs them)
**Frameworks:** GAMP 5 (2nd Edition, 2022), EU GMP Annex 11, 21 CFR Part 11, ICH Q9 (risk), and the FDA **Computer Software Assurance (CSA)** risk-based approach (final guidance Sept 2025, updated Feb 2026 — note: CSA is a CDRH/CBER *device* guidance, but its least-burdensome, intended-use/risk-based principles are widely adopted in pharma CSV alongside GAMP 5).
**Verifies:** That a computerized system is **fit for intended use**, with assured **data integrity (ALCOA+)**, throughout its lifecycle.
**Owner:** System owner + QA + IT/Automation + Validation.

---

## 1. Core Principles

1. **Fitness for intended use** is the goal — not test volume. Effort is scaled to **risk** (impact on product quality, patient safety, data integrity) and **system complexity** (GAMP category).
2. **Risk-based / CSA mindset:** decide *what* needs assurance based on intended use and process risk, then choose the *least-burdensome* method that gives confidence — scripted testing, unscripted/exploratory testing, or leveraged supplier/developer evidence. Reserve heavy scripted testing for **high-process-risk** functions.
3. **Leverage the supplier.** A capable, audited supplier's testing and documentation can be leveraged (don't re-test what the vendor already proved competently) — proportional to a supplier assessment.
4. **Data integrity is non-negotiable.** ALCOA+ (Attributable, Legible, Contemporaneous, Original, Accurate, + Complete, Consistent, Enduring, Available) governs every design and test decision.
5. **Lifecycle, not event.** Validation continues through operation: change control, periodic review, and maintaining the validated state until decommissioning.

---

## 2. GAMP 5 Software Categories (the routing key)

| Cat | Type | Examples | Validation emphasis |
|---|---|---|---|
| **1** | Infrastructure software | OS, databases, middleware, virtualization, network | Qualify infrastructure; record versions; rely on IT controls. No system "validation" per se. |
| **3** | Non-configured (COTS, used as-is) | Firmware-based instruments, off-the-shelf software with default config | Risk + supplier assessment; verify intended use (IQ/OQ-style); minimal/no config testing. |
| **4** | Configured | LIMS, MES, SCADA, eQMS, CDS configured to a process | Config specification + verify the **configuration**; functional testing of configured workflows; supplier leverage. |
| **5** | Custom / bespoke | Custom-coded applications, bespoke interfaces, custom scripts/macros | Full SDLC: design + code review, unit/integration testing, supplier audit; highest rigor. |

> *(GAMP Category 2 was retired in earlier editions and is not used.)* Categorization is a judgment recorded with rationale; mixed systems get categorized by component.

---

## 3. Standard CSV Deliverable Set

Scaled by category/risk — small/low-risk systems may combine documents.

### 3.0 Document Control Block (per deliverable)
### 3.1 Validation Plan (VP) — scope, system description, GAMP category + rationale, risk approach, deliverables, roles, acceptance, assumptions
### 3.2 URS — see `01_URS` (intended use, data-integrity & Part 11/Annex 11 requirements)
### 3.3 Supplier / Vendor Assessment — capability, quality system, audit (postal/remote/on-site per risk), what can be leveraged
### 3.4 Functional Specification (FS) / Configuration Specification (Cat 4) / Design Specification (Cat 5)
### 3.5 Risk Assessment — function-by-function (FMEA per ICH Q9); assigns process risk → assurance method
### 3.6 Traceability Matrix — see `05_RTM` (requirement → risk → spec → test)
### 3.7 Test/Assurance Activities — IQ/installation, OQ/functional & configuration, PQ/end-to-end; scripted vs. unscripted per risk; unit/integration tests for Cat 5
### 3.8 Data Integrity Controls — ALCOA+, audit trail, e-records/e-sig, time-stamps, sequencing
### 3.9 Validation Summary Report (VSR) — see `08_VSR`
### 3.10 Operational Procedures — backup/restore, DR/business continuity, security/access admin, audit-trail review, change control, periodic review, incident/problem management, decommissioning/data migration & archival

---

## 4. Cross-Cutting Compliance Elements (all categories)

- **21 CFR Part 11 / Annex 11:** controls over electronic records and signatures — secure access, audit trails, accurate copies, record retention, signature/record linkage, validation of the system.
- **Audit trail:** secure, computer-generated, time-stamped; **who, what, when, old/new value, reason** for GMP-critical changes; cannot be disabled by users; **audit-trail review** procedure in routine use.
- **Security & access:** unique IDs, role-based access, password policy, segregation of duties, periodic access review, no shared accounts for GMP actions.
- **Data integrity / ALCOA+:** at design and test time; consider dynamic vs. static data, true copies, data migration integrity.
- **Backup / restore / DR:** routine backup, periodic verified restore, defined RTO/RPO, business continuity.
- **Change control & configuration management:** every change risk-assessed; re-verification proportional; versions tracked.
- **Periodic review:** confirms the validated state is maintained (config, security, incidents, changes, audit-trail review effectiveness).
- **Decommissioning:** data migration/archival with integrity and continued readability for the retention period.

---

## 5. Workflows by GAMP Category

### 5.1 Category 1 — Infrastructure
**Goal:** qualified, controlled platform that other systems rely on.
1. Inventory platform components; record versions/builds.
2. Qualify infrastructure (installation/configuration baselines, patching process, time sync, network controls) under IT/qualification SOPs.
3. Establish controls: access, backup, monitoring, change/patch management, DR.
4. Document; reference from each hosted system's VP rather than re-qualifying per system.
**Assurance level:** low; rely on controlled IT processes and version records. No URS/IQ/OQ/PQ chain per application.

### 5.2 Category 3 — Non-Configured (used as-is / COTS)
**Goal:** confirm the off-the-shelf product, used with default settings, meets intended use.
1. URS (concise) + intended-use statement.
2. Supplier assessment (proportionate) — leverage vendor testing/documentation.
3. Risk assessment of intended-use functions.
4. Installation verification (IQ-style) + verify the functions you actually use meet requirements (focused functional checks; favor unscripted/exploratory where risk is low).
5. Procedures: backup, security, change control.
6. Summary report.
**Assurance level:** light; minimal-to-no configuration testing; heavy supplier leverage.

### 5.3 Category 4 — Configured (LIMS, MES, SCADA, eQMS, CDS)
**Goal:** verify the **configuration** of a standard product correctly implements the process.
1. URS → **Functional Specification** → **Configuration Specification** (every configured setting, workflow, calculation, report, role, interface defined and baselined).
2. Supplier assessment (leverage core-product testing; you validate **your configuration**, not the vendor's base code).
3. Function-by-function risk assessment → assurance method per function (high-process-risk → scripted/witnessed; lower → unscripted/leveraged).
4. Installation/IQ → Functional/OQ (test configured workflows, calculations, security roles, audit trail, interfaces) → PQ (end-to-end business process in production with real data/roles).
5. Data-integrity verification: audit trail content, e-sig/e-record linkage, access controls, true copies, backup/restore.
6. RTM, VSR, operational procedures (incl. periodic review, audit-trail review, change control).
**Assurance level:** moderate–high, concentrated on configured/critical functions; **do not re-test unconfigured core product the supplier already validated.**

### 5.4 Category 5 — Custom / Bespoke
**Goal:** assure custom-developed software through a full, controlled SDLC.
1. URS → FS → **Design Specification** (architecture, modules, data model, interfaces).
2. **Supplier audit** (typically on-site / in-depth) of the developer's quality system and SDLC.
3. Detailed risk assessment driving design and test coverage.
4. **Development controls:** coding standards, **code review**, version control.
5. **Unit testing → integration testing → system testing** (documented; trace to design/requirements).
6. IQ → OQ → PQ at the system level; data-integrity verification.
7. RTM (extends into design/code/unit-test refs), VSR, full operational procedures.
**Assurance level:** highest; the bespoke code itself must be assured, not just its configuration.

---

## 6. Special-Case Workflows

- **SaaS / Cloud (IaaS/PaaS/SaaS):** strong **supplier qualification** (security, availability, change notification, data residency, exit/portability, audit rights); shared-responsibility model documented; you validate **your configuration and intended use**, leverage the provider's controls, and contractually secure change notifications and data return. CSA's updated guidance explicitly contemplates SaaS/cloud — favor leveraged evidence + risk-based verification of your use.
- **Spreadsheets (often Cat 3 simple / Cat 5 if macro-driven):** lock the template under version control; protect formulas; verify calculations (input boundary/known-answer tests); control access; validate macros as custom code if present. Data-integrity controls (audit/access/backup) apply.
- **AI/ML or automation tools (bots) used in production/QMS:** the updated CSA guidance brings these into scope when used for production/QMS — risk-assess by intended use; define what "correct" means and how it's monitored (continuous monitoring is an accepted assurance activity); manage model/version changes under change control.
- **Legacy / inherited systems:** retrospective evaluation — gap assessment vs. current requirements, available evidence, risk-based remediation/requalification plan.

---

## 7. Writing & Execution Style Rules

- VP states the **GAMP category and rationale** and the **risk-based assurance strategy** up front — this is the document that justifies *how much* testing each function gets.
- For every high-process-risk function, document **why** the chosen assurance method (scripted/unscripted/leveraged) gives confidence — this is the heart of CSA documentation.
- Specifications are **baselined and version-controlled**; configuration specs list every GMP-relevant setting so configuration drift is detectable at periodic review.
- Tests carry pre-defined acceptance criteria; ALCOA+ and GDP apply to all test evidence (screenshots time-stamped, attributable, complete).
- Clearly separate **leveraged supplier evidence** (with the assessment that justifies leveraging it) from **site-executed assurance**.
- Maintain the validated state: every change risk-assessed; periodic review scheduled; audit-trail review performed and recorded.

---

## 8. Common Pitfalls
- Validating everything to Cat 5 rigor regardless of risk (wastes effort; the opposite failure — under-assuring a high-risk function — is worse).
- Re-testing vendor-validated core product instead of validating your configuration.
- Treating CSV as a one-time event and neglecting change control / periodic review.
- Weak or missing supplier assessment when leveraging vendor evidence.
- Audit-trail enabled but never reviewed; shared logins for GMP actions; backups never restore-tested.
- No documented rationale linking risk to the chosen assurance method (the single most common CSA-readiness gap).
