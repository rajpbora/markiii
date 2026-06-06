# Validation Summary Report (VSR) — Template & Authoring Guide

**Document type:** Summary / conclusion report (the document that releases the system to GMP use)
**Lifecycle position:** Written after all qualification phases (DQ/IQ/OQ/PQ or the CSV deliverable set) are executed and dispositioned. The capstone deliverable.
**Verifies/Declares:** That all planned validation activities were completed, results meet acceptance criteria, deviations are resolved/justified, and the system is in a **validated/qualified state and approved for GMP use.**
**Owner:** Validation (QA gives the final release approval).

---

## 1. What the VSR Does

The VSR is the **single document that summarizes the entire validation effort and formally concludes the validated state.** An auditor reads the VSR first to understand what was done, what the results were, what went wrong, and whether the system was correctly released. It must stand on its own: complete, conclusive, and traceable to the underlying evidence (which it summarizes, not reproduces).

It closes the loop opened by the Validation Plan / VMP: *"We planned X; here is what we did, what we found, and our conclusion."* Any deviation from the plan is explained.

---

## 2. Standard Section Set

### 2.0 Document Control Block (approval table; QA release signature is the operative one)
### 2.1 Purpose
### 2.2 Scope (system, boundaries, what this report covers)
### 2.3 System / Equipment Description
### 2.4 References (VMP/Validation Plan, URS, FS/DS, DQ, IQ, OQ, PQ / CSV deliverables, RTM, SOPs)
### 2.5 Definitions & Acronyms
### 2.6 Summary of Validation Activities — what was executed, when, by whom (DQ/IQ/OQ/PQ or CSV stream); state completion of each phase
### 2.7 Summary of Results — outcome of each phase against acceptance criteria
### 2.8 Deviation / Discrepancy Summary — every deviation: description, impact assessment, resolution/justification, status (all must be **closed** or have an approved disposition)
### 2.9 Requirements Traceability Status — confirm via the RTM (`05_RTM`) that every requirement is verified/closed; no open gaps or orphans
### 2.10 Change Control Summary — any changes during validation and their handling
### 2.11 Outstanding Items / Conditions — anything deferred (e.g., into operational monitoring), with justification and ownership; nothing GMP-critical left open
### 2.12 Training & Procedures Status — operating/cleaning/maintenance/computerized-system SOPs approved; staff trained
### 2.13 Residual Risk Statement — confirm residual risk is acceptable per the risk assessment
### 2.14 Conclusion & Release Statement — explicit statement that the system **is validated/qualified and approved for GMP use** (or conditions for release)
### 2.15 Maintenance of Validated State — handoffs to routine operation: calibration/PM schedule, change control, periodic review schedule, continued/ongoing verification (CPV) obligations, requalification triggers
### 2.16 Attachments — RTM, deviation log, key data summaries, protocol approval pages
### 2.17 Revision History

---

## 3. Writing Style Rules

- **Summarize, don't reproduce.** The VSR points to the executed protocols as the evidence of record; it does not re-run or re-attach all raw data.
- **Conclusive language.** The report must reach a clear verdict. The release statement is unambiguous: validated/qualified and approved for use, or released-with-conditions (conditions listed), or not released (why + path forward).
- **Every deviation accounted for.** No deviation may be left unresolved; each has an impact assessment and an approved disposition. An open critical deviation blocks release.
- **Traceability closed.** Cross-reference the RTM to assert 100% requirement coverage. State explicitly there are no open gaps/orphans.
- **Objective and factual.** Report what happened, including failures and their resolution — a VSR that hides deviations is a data-integrity problem.
- **Plan-to-result alignment.** Address each commitment from the Validation Plan; explain any deviation from plan.
- ALCOA+/GDP for the report itself; QA's release approval is the controlling signature.

---

## 4. Equipment / System Workflow Notes

Universal structure; content emphasis varies.

### 4.1 Equipment (mechanical, thermal, utilities)
Summarize DQ/IQ/OQ/PQ; for thermal/utilities, highlight mapping/lethality/extended-monitoring results and the qualified load patterns/operating envelope; define requalification triggers and monitoring handoff.

### 4.2 HVAC / Cleanroom / Utilities
Emphasize sustained-control evidence (seasonal/extended PQ), classification achieved, alert/action baselines established, and the routine monitoring program that maintains the state.

### 4.3 Automated / PLC- or SCADA-Controlled Equipment
Summarize both the equipment qualification and the computerized-system assurance; reference the CSV stream and confirm data-integrity controls verified.

### 4.4 Computerized Systems (CSV — see `06_CSV`)
Summarize per GAMP category and the risk-based assurance strategy; confirm: supplier assessment leveraged appropriately, configuration/design verified, data-integrity/Part 11/Annex 11 controls in place, backup/restore tested, and operational procedures (access admin, audit-trail review, change control, periodic review, DR) approved. The "maintenance of validated state" section is especially important here (periodic review cadence, change control, audit-trail review).

### 4.5 Cryogenic / Cold-Chain Storage (incl. MCB/WCB, CGT)
Summarize mapping/hold-time/excursion-response results and the qualified storage configuration; define continued monitoring, alarm management, and the excursion-assessment framework carried into routine operation.

---

## 5. Release Logic (the decision the VSR documents)

1. All planned phases executed and reviewed. ✔
2. All results meet acceptance criteria (or have approved justified dispositions). ✔
3. All deviations closed / dispositioned; no open critical deviation. ✔
4. RTM shows 100% requirement coverage; no gaps/orphans. ✔
5. SOPs approved; staff trained. ✔
6. Residual risk acceptable. ✔
7. Maintenance-of-state program defined (calibration/PM, change control, periodic review, CPV). ✔
→ **QA release: system approved for GMP use.**

If any item fails, the VSR documents either release-with-justified-conditions or non-release with the remediation path.

---

## 6. Common Pitfalls
- Reproducing raw data instead of summarizing and referencing it.
- Open or undocumented deviations at release.
- No explicit, unambiguous release statement.
- RTM coverage not confirmed (hidden gaps/orphans).
- Omitting the maintenance-of-validated-state handoff (calibration, change control, periodic review, CPV/requalification triggers).
- Treating the VSR as a formality rather than the genuine release decision.
