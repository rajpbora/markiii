# Requirements Traceability Matrix (RTM) — Template & Authoring Guide

**Document type:** Living traceability artifact (typically a controlled spreadsheet/table referenced by the validation plan)
**Lifecycle position:** Initiated when the URS is approved; maintained through specification, risk, testing, and reporting; finalized for the VSR; updated for the life of the system under change control.
**Verifies:** That **every requirement is designed, risk-assessed, tested, and met** — and that **no test exists without a requirement** (no orphans either direction).
**Owner:** Validation (with QA oversight).

---

## 1. What the RTM Does

The RTM is the connective tissue of the V-model. It demonstrates **bidirectional traceability**:

- **Forward (top-down):** every URS requirement → design spec → risk assessment → test (DQ/IQ/OQ/PQ) → result. Proves each need is verified.
- **Backward (bottom-up):** every test → the requirement it verifies. Proves no untraced/"orphan" testing and no scope creep.

A missing trace is one of the most common and most damaging inspection findings: an unverified requirement (gap) or an unjustified test (orphan). The RTM is the single artifact an auditor uses to confirm completeness at a glance.

---

## 2. Structure (Columns)

Implement as a controlled table. Recommended minimum columns:

| Column | Purpose |
|---|---|
| **Req ID** | Immutable URS identifier (e.g., `URS-AUTOCLAVE-FUNC-014`) |
| **Requirement (summary)** | Short restatement of the "shall" statement |
| **Category** | Functional / Performance / Data / Security / Safety / Regulatory, etc. |
| **Criticality** | Critical vs. Non-critical (product quality / patient safety / data integrity impact) |
| **Source** | Where the requirement originated (URS section, regulation, risk control) |
| **Design / Config reference** | FS/DS or configuration spec item that implements it |
| **Risk assessment ref** | FMEA/risk ID and resulting risk class (drives test rigor) |
| **Verification method** | DQ / IQ / OQ / PQ / leveraged supplier evidence / review |
| **Test/Protocol ref** | Specific protocol and step ID that verifies it |
| **Test result** | Pass / Fail / Pass-with-deviation |
| **Deviation ref** | Linked deviation number(s), if any |
| **Status** | Open / Verified / Closed / Obsolete |

Optional columns for complex systems: *Acceptance criterion*, *Re-test ref*, *Change control ref*, *Verified-by/date*.

---

## 3. Writing & Maintenance Style Rules

- **One row per atomic requirement.** If a URS requirement isn't atomic, the RTM exposes it (a row that needs two test refs in different phases is a sign the requirement should have been split).
- **IDs are immutable.** Superseded requirements are marked **Obsolete** with the change-control reference — never deleted or renumbered (preserves audit history).
- **Every cell traceable, no blanks.** Use **N/A + justification** where a column doesn't apply (e.g., a non-critical requirement verified by review rather than scripted test).
- **Bidirectional integrity check** before report: filter for (a) any requirement with no test ref → gap; (b) any test step with no requirement → orphan. Resolve both.
- **Risk drives method.** Critical requirements → scripted/witnessed verification; non-critical → may be covered by review or unscripted testing (record the rationale — aligns with CSA risk-based assurance, see `06_CSV`).
- **Living document under change control.** Any URS change, added requirement, or new test re-versions the RTM in lockstep. A change that adds a requirement adds a row; a change that removes one marks it obsolete.
- Keep it **machine-filterable** — consistent ID formats and controlled vocabulary in Category/Criticality/Status so it can be sorted and audited quickly (Excel/Power Query, or a validation tool).

---

## 4. How the RTM Threads Through the Lifecycle

1. **URS approved** → seed the RTM: one row per requirement with ID, summary, category, criticality.
2. **Design/Config approved** → populate design/config reference.
3. **Risk assessment** (e.g., FMEA per ICH Q9) → populate risk ref and class; this sets verification rigor.
4. **Protocols written** → populate verification method and protocol/step refs.
5. **Execution** → populate results and any deviation refs.
6. **VSR** (`08_VSR`) → confirm all rows Verified/Closed; the RTM is a key VSR attachment demonstrating completeness.
7. **Operational life** → update under change control for every modification, periodic review, or requalification.

---

## 5. Equipment / System Workflow Notes

The RTM structure is universal; the **depth** scales with system complexity and risk.

- **Simple mechanical equipment:** few requirements, mostly IQ/OQ traces; lean RTM.
- **Thermal/utilities:** add performance/range and PQ (mapping, extended monitoring) traces; criticality concentrated on process-critical parameters.
- **Automated/PLC/SCADA:** split mechanical vs. computerized requirements; the computerized rows carry risk refs and CSV-stream protocol references.
- **Pure computerized systems (LIMS/MES/eQMS):** the RTM is dominated by functional/config/data-integrity requirements; **risk class per requirement drives the CSA test method** column heavily (scripted vs. unscripted vs. leveraged supplier evidence). For GAMP Cat 4/5, expect design/config and code/unit-test references in addition to IQ/OQ/PQ. See `06_CSV`.
- **Cryo/cold-chain:** trace mapping, alarm, hold-time, and excursion-handling requirements to the relevant OQ/PQ studies; criticality high on temperature integrity and monitoring data.

---

## 6. Common Pitfalls
- Building the RTM **after** testing (it should drive testing, not document it retrospectively).
- Orphan tests (scope creep) and unverified requirements (gaps) left unresolved at VSR.
- Deleting obsolete requirements instead of marking them obsolete.
- Compound requirements that need multiple unrelated test refs.
- RTM and URS drifting out of sync after a change (both must move under one change control).
