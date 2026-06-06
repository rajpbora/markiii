# Performance Qualification (PQ) — Template & Authoring Guide

**Document type:** Qualification protocol + executed record
**Lifecycle position:** Final qualification phase; executed after OQ is complete and approved. Pre-approved before execution.
**Verifies:** That the system **consistently performs as intended under actual or simulated production conditions**, with representative loads/product, over enough runs to demonstrate reproducibility.
**Owner:** Validation / Process / Manufacturing (QA approves).

---

## 1. What PQ Establishes

PQ provides documented evidence that the system, **operated by trained staff using approved procedures under real conditions**, reliably and reproducibly produces the intended outcome. It answers: *"Does it consistently deliver the required result in routine use?"*

- **Prerequisite:** OQ complete and approved; deviations dispositioned. Approved operating SOPs in place (PQ is run *as production would*). Operators trained.
- **Distinguishing feature:** PQ uses **actual product or a representative surrogate**, real loads/recipes, and **replicate runs** to demonstrate consistency (commonly three consecutive successful runs, where justified by risk — the number must be **rationale-driven**, not reflexively three).
- **Boundary vs. OQ:** OQ proved the equipment *can* operate across its range; PQ proves the *process* on that equipment is reproducible in use.

> PQ and Process Performance Qualification (PPQ, the process-validation Stage 2 per the FDA Process Validation lifecycle) overlap conceptually. For equipment, "PQ" usually means equipment performance under load; for the process, "PPQ" demonstrates the manufacturing process. Define which you mean in Scope and reference the governing validation plan.

---

## 2. Standard Section Set

### 2.0 Document Control Block (protocol approvals dated **before** execution)
### 2.1 Purpose
### 2.2 Scope (state whether equipment PQ, process PPQ, or both; define loads/product used)
### 2.3 System / Process Description
### 2.4 References (URS, OQ, validation/process validation plan, batch records, SOPs, analytical methods)
### 2.5 Definitions & Acronyms
### 2.6 Responsibilities
### 2.7 Prerequisites (OQ approved; SOPs approved; operators trained; analytical methods validated; materials/product available)
### 2.8 Test/Measurement & Analytical Equipment (instrument | ID | cal due | method ref)
### 2.9 Acceptance Criteria (per run and across runs; include statistical basis where applicable)
### 2.10 Performance Test Items / Run Design (body — §3)
### 2.11 Sampling Plan & Analytical Methods
### 2.12 Deviation / Discrepancy Handling
### 2.13 Data Analysis & Statistical Treatment
### 2.14 Attachments Log (raw data, batch records, lab results, trends)
### 2.15 Execution Summary & Conclusion (state achieved validated/qualified state)
### 2.16 Revision History

---

## 3. PQ Run Design (Body)

Define **what is run, how many times, under what conditions, what is sampled, and what "consistent" means**.

**Per-run structure:** `Run ID | Conditions (recipe/load/setpoints) | Parameters monitored | Samples taken (point, count) | Acceptance criterion | Actual result | Pass/Fail | Executed/Verified`.

**Universal PQ elements:**
1. **Representative conditions** — actual product or justified surrogate; routine recipe/load; normal operators and SOPs.
2. **Worst-case load patterns** — where applicable, qualify the hardest-to-process configuration (max/min load, densest pattern).
3. **Replicate runs** — N consecutive successful runs with documented rationale for N.
4. **Critical parameter monitoring** — record CPPs/critical aspects throughout each run.
5. **Sampling plan** — locations, frequency, sample size, with statistical rationale.
6. **Analytical testing** — validated methods; predetermined specs.
7. **Reproducibility / consistency criteria** — within-run and run-to-run variability limits; trend/statistical evaluation.

---

## 4. Writing & Execution Style Rules

- Pre-approved protocol; executed under approved production SOPs (PQ mirrors routine operation, not a special "test mode").
- Acceptance criteria are **predetermined, quantitative, and tied to product/process requirements** — including the **consistency** criterion across runs, not just per-run pass/fail.
- State the **rationale for run count and sampling** (risk- and statistics-based). "Three runs" is a convention, not a regulation — justify it.
- Capture raw data and attach lab results/batch records; ALCOA+ and GDP throughout.
- Define in advance how a single failing run is handled (investigation, root cause, impact on the run series).
- Conclusion explicitly states the **qualified/validated state** and any **monitoring/continued-verification** obligations handed off to routine operation (CPV/ongoing process verification).

---

## 5. Equipment / System Workflows

### 5.1 Mechanical / Process Equipment (mixers, granulators, fillers, presses)
Run representative batches; monitor CPPs (speed, time, pressure, fill weight/volume); sample for uniformity/weight/content; demonstrate consistency across replicate batches and worst-case settings.

### 5.2 Thermal / Sterilization Equipment (autoclaves, ovens, lyophilizers)
- **Loaded** thermal qualification with biological indicators (BIs) and/or chemical indicators as appropriate; demonstrate lethality (e.g., F0/Fh) at the **cold spot** for each qualified load pattern.
- Replicate runs per load; verify sterility assurance / depyrogenation (≥3-log endotoxin reduction for ovens) acceptance.
- Lyophilization: product temperature/profile reproducibility, cake/moisture, across replicate cycles.

### 5.3 HVAC / Cleanroom / Utilities
- **Extended/seasonal monitoring** — PQ often spans phases (e.g., Phase 1 as-built/at-rest short term; Phase 3 in-operation over an extended period and across seasons for HVAC) demonstrating sustained control of particulates, viables, pressure, RH.
- PW/WFI: typically a multi-phase PQ (e.g., ~2–4 weeks intensive then extended ~1 year) sampling all points for chemical/microbial attributes to establish reliable production and an alert/action baseline.

### 5.4 Automated / PLC- or SCADA-Controlled Equipment (filling lines, bioreactors, CIP/SIP)
- Demonstrate the **integrated process** runs reproducibly: CIP/SIP cleaning validation tie-ins, batch execution, recipe reproducibility, data capture integrity across runs.
- Coordinate with `06_CSV` for the data/records aspects.

### 5.5 Laboratory Instruments (HPLC, balances, particle counters)
- PQ = **intended-use / performance verification**: system suitability, method performance, ongoing performance checks under the analyst's real method on real/representative samples.
- Establish ongoing performance-check frequency feeding routine use.

### 5.6 Pure Computerized Systems (LIMS/MES/eQMS)
- PQ ≈ **end-to-end business-process verification** in the production environment with real workflows, real roles, representative data volumes, and the interfaces live.
- Verify the system supports the GMP process reliably (e.g., a batch released end-to-end, an OOS workflow run to closure). Right-size per CSA/GAMP (`06_CSV`).

### 5.7 Cryogenic / Cold-Chain Storage (LN₂ dewars, ULT/CTUs, MCB/WCB storage)
- **Loaded performance/hold studies**: demonstrate the unit holds the storage condition with representative load over time; worst-location and worst-case fill verified.
- Power-/supply-loss hold-time under load; open-door/handling excursions characterized; alarm/excursion response demonstrated; continued monitoring obligations defined.
- This is the natural place to tie multi-lot storage acceptance and excursion-assessment logic into a defensible qualified-state conclusion.

---

## 6. Common Pitfalls
- Skipping worst-case load patterns (best-case only doesn't prove robustness).
- Run count with no documented rationale; treating "3" as automatic.
- No predefined consistency/variability criterion — only per-run pass/fail.
- Running PQ in a special mode instead of under approved production SOPs.
- Not defining the hand-off to continued/ongoing verification (CPV) at conclusion.
