# User Requirements Specification (URS) — Template & Authoring Guide

**Document type:** Specification (lifecycle anchor)
**Lifecycle position:** First controlled deliverable. Written *before* design, procurement, or vendor selection is finalized. Source of all downstream traceability.
**Owner:** End user / process owner (with QA, Engineering, Validation, IT/Automation, EHS as contributors).

---

## 1. What a URS Is (and Is Not)

The URS captures **what** the user needs the equipment or system to do — never **how** the vendor achieves it. It is solution-agnostic. If a statement could only be written after a specific vendor was chosen, it belongs in a Functional/Design Specification, not the URS.

| The URS contains | The URS does NOT contain |
|---|---|
| Needs, intended use, operating ranges, regulatory drivers | Vendor part numbers, PLC tag names, P&ID line numbers |
| Testable "shall" requirements | Implementation method, code, wiring details |
| Risk drivers (product/patient/data impact) | Test scripts or acceptance evidence |

The URS is the **demand** side of the V-model. Every requirement here must eventually be verified by DQ, IQ, OQ, or PQ and tracked in the RTM (see `05_RTM`).

---

## 2. Standard Section Set

> Use every section. If a section is not applicable, retain the heading and state **"Not applicable — [justification]"** rather than deleting it (preserves the numbering for traceability across systems).

### 2.0 Document Control Block (header on page 1)
- Title, document number, version/revision, effective date
- Author, reviewer(s), approver(s) with roles — minimum: Author (process owner), QA, Validation; add Engineering, IT, EHS as relevant
- Approval signature/date table (wet or 21 CFR Part 11–compliant e-sig)

### 2.1 Purpose
One short paragraph: why this document exists and what system it governs.

### 2.2 Scope
- **In scope:** the equipment/system, its boundaries, interfaces, and the GMP processes it supports.
- **Out of scope:** explicitly list excluded items (e.g., facility utilities supplied as a prerequisite, upstream/downstream equipment qualified separately). Ambiguous scope is the #1 cause of test-phase deviations.

### 2.3 System / Equipment Overview
A neutral description of the intended function. A simple block diagram or boundary diagram is strongly recommended.

### 2.4 Definitions, Acronyms, and References
- Definitions and acronyms table.
- References: applicable regulations (e.g., 21 CFR 210/211, 21 CFR Part 11, EU GMP Annex 11, Annex 1 if sterile), corporate VMP/SOPs, standards (ASTM E2500, GAMP 5 2nd Ed., ISO/IEC where relevant), and project documents.

### 2.5 Requirements (the body)
Organize requirements into the categories below. Each requirement gets a **unique, immutable ID**.

**Recommended categories:**
1. **Functional / Operational** — what the system must do (process steps, modes, sequences).
2. **Performance / Capacity** — throughput, ranges, accuracy, precision, cycle time, recovery, uptime.
3. **Operating Environment** — temperature, humidity, classification (e.g., ISO 7/Grade C), vibration, utilities required.
4. **Data & Records** — what data is generated, retained, ALCOA+ expectations, retention period, reporting/printout needs.
5. **Electronic Records / Part 11 / Annex 11** — audit trail, e-signatures, time/date stamps, sequencing (only if computerized — cross-reference `06_CSV`).
6. **Security & Access Control** — role-based access, authentication, segregation of duties.
7. **Interfaces** — to MES/LIMS/SCADA/historian/ERP, BMS/EMS, other equipment, networks.
8. **Safety / EHS** — interlocks, emergency stops, guarding, pressure relief, containment, ergonomic needs.
9. **Materials of Construction / Product Contact** — surface finish (Ra), USP Class VI / FDA-grade contact materials, cleanability, drainability.
10. **Maintenance, Calibration & Spares** — calibratable instruments, PM access, critical spares, lubricant grades (food/pharma grade where contact-risk).
11. **Documentation & Training** — manuals, MoC certs, calibration certs, training deliverables, language.
12. **Regulatory & Compliance** — applicable predicate rules, data integrity, change control expectations.
13. **Constraints & Assumptions** — footprint, utility limits, integration dependencies, decommissioning.

### 2.6 Acceptance Criteria (summary)
High-level statement that the system is accepted when all requirements are verified and traced through the RTM and the deviations are closed.

### 2.7 Assumptions, Dependencies, and Exclusions
Things presumed true (e.g., "WFI supplied at point of use within spec") that, if false, invalidate requirements.

### 2.8 Risk Classification Reference
State how each requirement's criticality is determined (product quality, patient safety, data integrity impact) — typically per ICH Q9. This drives test rigor downstream (a critical requirement gets a scripted, witnessed test; a non-critical one may get a verification check).

### 2.9 Revision History

---

## 3. Writing Style Rules

A requirement is well-formed when it is **atomic, testable, unambiguous, traceable, and necessary**.

| Rule | Do | Don't |
|---|---|---|
| Use "shall" for mandatory | "The system **shall** maintain chamber temperature at 2–8 °C." | "The system should ideally keep it cold." |
| One requirement per ID (atomic) | Split compound needs into separate IDs | "...shall heat, cool, log, and alarm." |
| Make it testable | "...within ±0.5 °C of setpoint" | "...accurately" / "...as needed" |
| Quantify | Numbers, ranges, tolerances, units | "fast," "robust," "user-friendly" |
| Stay solution-neutral | "shall record batch ID with each result" | "shall use the Siemens S7 PLC tag DB10" |
| Avoid weasel words | — | "etc.," "and/or," "appropriate," "sufficient," "approximately" (unless tolerance given) |

**Forbidden vague terms** (each is a future deviation): *user-friendly, state-of-the-art, robust, flexible, fast, minimal, optimal, easy, approximately (without a tolerance).*

**ID convention (recommended):** `URS-<SYSTEM>-<CATEGORY>-<NNN>`
Example: `URS-AUTOCLAVE-FUNC-014`. Once issued, an ID is **never reused or renumbered** — superseded requirements are marked obsolete, not deleted.

**Requirement attributes to capture per requirement** (table format works best):
`ID | Requirement (shall statement) | Category | Criticality (Critical/Non-critical) | Source | Verification method (DQ/IQ/OQ/PQ) | RTM ref`

---

## 4. Equipment / System Workflows

The core section set above is universal. Use the type-specific notes below to populate Section 2.5 correctly.

### 4.1 Process Equipment with No Computer Control (e.g., manual press, simple vessel, depyrogenation tunnel mechanicals)
- Emphasize: MoC/product contact, surface finish, utilities, mechanical safety, cleanability.
- Lighten: Part 11, audit trail, e-records categories (mark N/A).
- Verification routes mostly to IQ (installation/MoC) and OQ (operating ranges).

### 4.2 Thermal / Sterilization Equipment (autoclaves, depyrogenation ovens, lyophilizers, WFI stills)
- Add explicit ranges for the lethality/process parameters (e.g., temperature uniformity, F0/Fh expectations, vacuum integrity, condensate removal).
- Define load patterns to be qualified (drives PQ — see `04_PQ`).
- Capture probe/sensor accuracy and calibration traceability as URS data requirements.
- Cross-reference cleaning/cleanability for product-contact surfaces.

### 4.3 Cleanroom / HVAC / Utilities (HVAC, EMS, compressed gases, WFI/PW generation & distribution)
- Anchor to classification standards (ISO 14644, EU GMP Annex 1 for sterile).
- Requirements for recovery time, pressure cascade, air changes, particle/viable limits, alert/action levels.
- These typically run a longer PQ (e.g., seasonal/extended monitoring) — flag the duration expectation here.

### 4.4 Automated / PLC- or SCADA-Controlled Equipment (filling lines, bioreactors, CIP/SIP skids)
- Split clearly: *mechanical/process* requirements (this URS) vs. *computerized* requirements.
- For the computerized layer, write Part 11/Annex 11, security, audit trail, and data requirements here, then route detailed CSV activity per `06_CSV` and the system's GAMP category.
- Define control modes (auto/manual/maintenance), recipe/parameter management, and alarm classes.

### 4.5 Laboratory Instruments / Bench Systems (HPLC, balances, particle counters, plate readers)
- Often qualified via vendor IQ/OQ + user PQ/MET (method/system suitability).
- Capture data integrity needs heavily (Annex 11/Part 11), CDS interface, audit trail, e-sig.
- Define performance via analytical acceptance (e.g., system suitability) rather than process load.

### 4.6 Pure Computerized Systems (LIMS, MES, eQMS, historian, ERP-GMP modules)
- The URS becomes the dominant specification; "installation" is largely software/infrastructure.
- Drive everything through `06_CSV` and the GAMP category workflow.
- Heaviest emphasis on data integrity (ALCOA+), access/security, audit trail, backup/restore/DR, interfaces, and reporting.

### 4.7 Single-Use / Disposable-Based Systems (CGT, MCB/WCB handling, single-use bioreactors)
- Emphasize extractables/leachables expectations, gamma-irradiation/sterility assurance of consumables, lot traceability, and chain-of-identity/chain-of-custody requirements.
- Cold-chain/cryo storage requirements (e.g., LN₂ dewars, mapping, alarm/excursion handling) belong here as performance + data requirements; route mapping to PQ.

---

## 5. Authoring & Approval Workflow

1. Process owner drafts requirements with SME input.
2. Cross-functional review (QA, Validation, Engineering, IT, EHS) — verify each requirement is atomic, testable, and traceable.
3. Risk classification applied (criticality per requirement).
4. Approve under change control; issue with a unique document number and version.
5. Lock IDs; populate the RTM (`05_RTM`) with one row per requirement.
6. Any later change goes through change control and re-versions the URS — the RTM is updated in lockstep.

---

## 6. Common Pitfalls

- Mixing "how" into the URS (constrains vendors, creates untestable obligations).
- Compound requirements that can't get a clean pass/fail.
- Orphan requirements never traced to a test (RTM gap = audit finding).
- "Gold-plating" — requiring capability the process doesn't need (every requirement must be verified, so each one is a cost).
- Vague performance language with no tolerance/units.
