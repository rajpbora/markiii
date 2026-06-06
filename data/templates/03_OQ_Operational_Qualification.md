# Operational Qualification (OQ) — Template & Authoring Guide

**Document type:** Qualification protocol + executed record
**Lifecycle position:** Executed after IQ is complete and approved. Pre-approved before execution.
**Verifies:** That the system **operates as intended across the full specified operating ranges and limits** — empty/no-product or with surrogate, challenging the design rather than the routine process.
**Owner:** Validation / Engineering (QA approves; SMEs execute).

---

## 1. What OQ Establishes

OQ provides documented evidence that the system **functions correctly throughout its operating range**, including at limits and under fault/recovery conditions. It answers: *"Does it do what it's supposed to do, everywhere it's supposed to work, including worst case?"*

- **Prerequisite:** IQ complete and approved; deviations dispositioned. Instruments calibrated and in date.
- **Boundary vs. IQ:** IQ confirmed the install and that safety hardware is *present*; OQ *functionally tests* it (e.g., trip the E-stop and verify the stop; force a high-temp alarm and verify it annunciates and acts).
- **Boundary vs. PQ:** OQ tests the equipment's capability (often empty/surrogate, at extremes). PQ tests the **process** under actual/representative production conditions and loads (often replicate runs). Don't run product PQ challenges under OQ.

---

## 2. Standard Section Set

Same control framework as IQ — only the body differs.

### 2.0 Document Control Block (protocol approvals dated **before** execution)
### 2.1 Purpose
### 2.2 Scope
### 2.3 System / Equipment Description
### 2.4 References (URS, FS/DS, IQ, vendor manuals, relevant SOPs, calibration procedures)
### 2.5 Definitions & Acronyms
### 2.6 Responsibilities
### 2.7 Prerequisites (IQ approved; calibrations current; required SOPs drafted; training)
### 2.8 Test/Measurement Equipment (instrument | ID | cal due | cert ref)
### 2.9 Acceptance Criteria (overall + per test)
### 2.10 Functional / Operational Test Items (body — §3)
### 2.11 Deviation / Discrepancy Handling
### 2.12 Attachments Log (data printouts, trends, screenshots)
### 2.13 Execution Summary & Conclusion
### 2.14 Revision History

---

## 3. OQ Test Items (Body)

Each test: **Step ID | Objective | Test method | Acceptance criterion | Expected result | Actual result | Pass/Fail | Executed/Verified (initials/date)**.

**Universal OQ test categories:**

1. **Power-up / start-up & shutdown sequences** — controlled start, normal shutdown, expected end states.
2. **Functional operation** — each operating mode and function performs per URS/FS.
3. **Operating range / setpoint verification** — at low, nominal, and high setpoints; verify control holds within tolerance.
4. **Worst-case / limit challenges** — operate at the edges of the specified range; confirm behavior.
5. **Alarms & interlocks** — induce each critical alarm/interlock condition; verify annunciation, logging, and the system's protective action.
6. **Safety features (functional)** — E-stop, door interlocks, guarding interlocks, relief — verify they act.
7. **Power / utility failure & recovery** — simulate loss and restoration; verify safe state, data retention, and defined recovery (no silent data loss; resumes to known state).
8. **Security & access control** — verify role-based access levels behave as defined; unauthorized actions blocked (computerized systems).
9. **Audit trail / data capture** — verify critical actions are recorded with who/what/when (computerized — link `06_CSV`).
10. **Data backup & restore** — perform a backup and a restore; verify integrity (computerized).
11. **Control loop / sequence verification** — control loops respond correctly; sequence of operations executes in order.
12. **Print/report generation** — verify required records/printouts are accurate and complete.

Define **how many points** per range (e.g., low/mid/high, or per a sampling rationale) and the **rationale** for challenge selection (worst-case justification).

---

## 4. Writing & Execution Style Rules

- Protocol written in imperative/future, **pre-approved**, then executed contemporaneously (ALCOA+, GDP).
- State the **rationale** for each challenge — particularly worst-case selection — so an auditor sees the scientific basis.
- Acceptance criteria must be **quantitative and pre-defined** (no judging "good enough" at execution).
- Record actual values and attach trends/printouts; "Pass" without data is not evidence.
- Forced-fault tests (alarms, interlocks, power loss) must define **how** the condition is induced and the **expected protective response**.
- Deviations: number, assess impact, disposition before report approval; re-test as needed and reference the original step.
- N/A entries carry justification; no blanks.

---

## 5. Equipment / System Workflows

### 5.1 Mechanical / Process Equipment
Range-test speeds, pressures, temperatures, mix times; verify control holds; functionally test guards/E-stops; verify mode transitions (auto/manual).

### 5.2 Thermal / Sterilization Equipment (autoclaves, ovens, lyophilizers)
- **Empty-chamber temperature distribution / mapping** (often considered OQ) — define probe count/locations, acceptance for uniformity (e.g., max spread within tolerance), come-up/dwell behavior.
- Vacuum/leak-rate test, steam penetration prerequisites, pressure-temperature relationship checks, door interlock and over-pressure interlock function.
- Alarm challenges (over/under temperature, low water, door open). Load-pattern PQ follows in `04_PQ`.

### 5.3 HVAC / Cleanroom / Utilities
- Airflow volume/velocity, air change rate, pressure cascade, HEPA integrity (DOP/PAO), recovery time test, temperature/RH control across range.
- For PW/WFI/clean steam: TOC/conductivity/microbial *capability* checks at extremes; alarm challenges; loop control. Extended microbial/seasonal monitoring is PQ.
- EMS: sensor accuracy, alarm setpoints and annunciation, failure/recovery.

### 5.4 Automated / PLC- or SCADA-Controlled Equipment
- Functional test of every control function, recipe/parameter handling, sequence of operations, mode transitions.
- Security/access levels, audit trail capture, alarm management, power-loss recovery, backup/restore.
- Coordinate scope with `06_CSV`: OQ here verifies operational behavior; software lifecycle rigor is set by GAMP category.

### 5.5 Laboratory Instruments (HPLC, balances, particle counters)
- Often vendor OQ (module-level performance: pump flow/precision, detector linearity/noise, oven accuracy, injector carryover; balance linearity/repeatability/eccentricity) reviewed/approved by the user.
- Verify CDS functions, audit trail, e-sig, access control (data integrity emphasis).
- Method/system-suitability and intended-use performance go to PQ.

### 5.6 Pure Computerized Systems (LIMS/MES/eQMS)
- OQ ≈ **functional/configuration verification**: each configured function, workflow, calculation, report, interface message, security role, and audit-trail behavior tested against the FS/config spec.
- Apply CSA risk-based right-sizing per `06_CSV`: high-process-risk functions get scripted/witnessed tests; lower-risk functions may use unscripted/exploratory or leveraged supplier evidence — with documented rationale.

### 5.7 Cryogenic / Cold-Chain Storage (LN₂ dewars, ULT/CTUs)
- **Empty/loaded temperature mapping** (distribution study) — define sensor grid and duration, acceptance for uniformity and worst-location.
- Open-door recovery time, alarm setpoint verification and annunciation (local + remote), backup supply/redundancy function, power-loss hold-time challenge, controlled rate behavior where applicable.

---

## 6. Common Pitfalls
- Testing only at nominal setpoint (no range/worst-case) — leaves the operating envelope unproven.
- Subjective acceptance criteria decided at execution.
- Confusing capability testing (OQ) with process/load testing (PQ).
- Forced-fault tests with no defined induction method or expected protective response.
- Audit-trail/security tests skipped on computerized systems.
