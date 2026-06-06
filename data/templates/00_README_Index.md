# cGMP Qualification / Validation — Document Template Library

A set of reusable authoring guides for the core qualification and validation deliverables in a cGMP environment. Each file defines the document's **purpose, section set, writing style, and equipment/system-specific workflows**, and is written to be applied to any equipment or computerized system.

## Files
| # | File | Document |
|---|---|---|
| 01 | `01_URS_User_Requirements_Specification.md` | User Requirements Specification |
| 02 | `02_IQ_Installation_Qualification.md` | Installation Qualification |
| 03 | `03_OQ_Operational_Qualification.md` | Operational Qualification |
| 04 | `04_PQ_Performance_Qualification.md` | Performance Qualification |
| 05 | `05_RTM_Requirements_Trace_Matrix.md` | Requirements Traceability Matrix |
| 06 | `06_CSV_Computer_System_Validation.md` | Computer System Validation (incl. GAMP category workflows) |
| 07 | `07_SOP_Standard_Operating_Procedure.md` | Standard Operating Procedure |
| 08 | `08_VSR_Validation_Summary_Report.md` | Validation Summary Report |

## How they fit together (the V-model)

```
 SPECIFY (demand)                              VERIFY (supply)
 ----------------                              ----------------
 URS ........................................  PQ   (does it perform in real use?)
   Functional / Config / Design Spec ........  OQ   (does it operate across ranges?)
     Detailed design / install ..............  IQ   (is it installed per spec?)
                                  \          /
                                   Build / Configure / Install

 RTM threads horizontally across every level: each requirement is traced to its
 design, its risk control, and the test that verifies it — both directions.

 CSV governs any computerized layer (GAMP category sets the rigor) and runs in
 parallel, feeding IQ/OQ/PQ and the data-integrity controls.

 SOPs must be approved and trained before PQ (operations run as production would).

 VSR concludes the effort and releases the validated/qualified state.
```

## Sequence of use
1. **URS** — capture needs (solution-agnostic), classify criticality.
2. **RTM** — seed one row per requirement; it now drives everything.
3. **(Design/Config/Risk)** — specify and risk-assess (ICH Q9); for computerized systems, set GAMP category via **CSV**.
4. **IQ → OQ → PQ** — pre-approved protocols, executed with ALCOA+ evidence.
5. **SOPs** — approved and trained before PQ; operational SOPs for life of system.
6. **VSR** — summarize, confirm RTM closure, disposition deviations, release.
7. **Maintain the validated state** — calibration/PM, change control, periodic review, continued/ongoing verification, requalification triggers.

## Shared conventions across all documents
- **Pre-approval before execution** for all protocols; **ALCOA+** and **Good Documentation Practice** for all records.
- **Immutable requirement IDs**; superseded items marked obsolete, never deleted.
- **Risk drives rigor** (ICH Q9; CSA risk-based assurance for software) — critical/high-process-risk items get the most scrutiny.
- **No blanks** — use *N/A + justification*.
- **Living artifacts under change control** — URS and RTM move in lockstep with any change.

## Key references embedded in the set
21 CFR 210/211 · 21 CFR Part 11 · EU GMP Annex 11 (and Annex 1 for sterile) · ICH Q9 (Quality Risk Management) · ASTM E2500 · GAMP 5 (2nd Ed., 2022) · FDA Process Validation lifecycle · FDA Computer Software Assurance (CSA) final guidance, Sept 2025 / updated Feb 2026.

> These are authoring guides/templates, not a substitute for your site VMP and QMS. Align section numbering, approval roles, and retention to your local procedures before use.
