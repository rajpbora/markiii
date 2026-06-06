# Installation Qualification (IQ) — Template & Authoring Guide

**Document type:** Qualification protocol + executed record
**Lifecycle position:** First execution phase after DQ approval and physical installation (SAT). Must be **pre-approved before execution**.
**Verifies:** That the equipment/system is **received, installed, and documented** as specified — *before* any operational testing.
**Owner:** Validation / Engineering (executed by qualified personnel; QA approves protocol and report).

---

## 1. What IQ Establishes

IQ provides documented, objective evidence that the system **as installed** conforms to the approved design (DQ), the URS, the purchase specification, and the manufacturer's recommendations. It answers: *"Is the right equipment, installed correctly, in the right place, with the right documentation and utilities?"*

IQ does **not** test function under operating conditions — that is OQ. Confirm the boundary up front: powering on to confirm it energizes is IQ; running operating ranges and challenges is OQ.

**Prerequisites that must be satisfied and referenced before IQ execution:**
- Approved URS and design documents (FS/DS), DQ complete.
- Factory Acceptance Test (FAT) / Site Acceptance Test (SAT) complete, deviations dispositioned.
- Approved IQ protocol (this document), with all attachments and forms.
- Test/measurement instruments to be used are calibrated and within due date (record IDs/cal due dates in the protocol).
- Executors trained on the protocol and on the equipment; GMP/safety training current.

---

## 2. Standard Section Set

### 2.0 Document Control Block
Title, document number, version, effective date; protocol approval table (Author, Reviewer, QA, SME) **with signatures dated before execution**; separate report approval table for post-execution.

### 2.1 Purpose
### 2.2 Scope (system boundary; what is and isn't covered by this IQ)
### 2.3 System / Equipment Description (make, model, intended use, location)
### 2.4 References (URS, FS/DS, DQ, P&IDs, GA drawings, vendor manuals, SOPs, VMP)
### 2.5 Definitions & Acronyms
### 2.6 Responsibilities (matrix: who executes, reviews, approves, dispositions deviations)
### 2.7 Prerequisites & Assumptions (the list in §1 above, as a verifiable checklist)
### 2.8 Test/Measurement Equipment (table: instrument, ID, calibration due date, cal cert ref)
### 2.9 Acceptance Criteria (overall: every verification meets its criterion or has an approved deviation)
### 2.10 Verification Items (the body — see §3)
### 2.11 Deviation / Discrepancy Handling (how anomalies are logged, assessed, resolved)
### 2.12 Attachments Log (drawings, certs, screenshots, raw data, vendor docs)
### 2.13 Execution Summary & Conclusion (completed post-execution: state achieved, residual items)
### 2.14 Revision History

---

## 3. IQ Verification Items (Body)

Each verification is a discrete, numbered test step with: **Step ID | Description | Acceptance criterion | Method/reference | Expected vs. actual result | Pass/Fail | Executed by/date | Verified by/date**.

**Universal IQ checks:**

1. **Equipment identification** — manufacturer, model, serial number, asset/equipment ID tag, against PO/spec.
2. **Component inventory** — major components installed per BOM/drawings (motors, pumps, valves, sensors, panels).
3. **Drawings as-built** — installation matches P&IDs/GA drawings; redlines captured.
4. **Materials of construction** — product-contact MoC verified against MoC certs (e.g., 316L SS, Ra surface finish, USP Class VI elastomers).
5. **Utilities connection** — electrical (voltage/phase), pneumatic, water (PW/WFI), steam (clean/plant), gases, drains, HVAC — connected per spec and within range. (Connection only; performance is OQ.)
6. **Software/firmware version** — recorded for controllers, HMI, instruments; matches approved config (link to `06_CSV`).
7. **Instrument calibration** — installed critical instruments calibrated and within due date; cal certs attached.
8. **Lubricants/fluids** — grade verified (food/pharma grade where product-contact risk).
9. **Spare parts** — critical spares received/identified.
10. **Documentation package** — O&M manuals, MoC certs, weld/passivation/boroscopy records (for piping), pressure test certs, datasheets present and version-controlled.
11. **Safety features present** — E-stops, guards, relief devices, interlocks installed (presence/installation; functional test is OQ).
12. **Environment** — installation location classification, ambient conditions, clearances, leveling.
13. **Labeling/tagging** — equipment, valves, instruments tagged per drawings; GMP status labeling.
14. **Grounding/bonding & containment** — as applicable.

---

## 4. Writing & Execution Style Rules

- Protocol is written in **future/imperative** ("Verify that...", "Record the..."), approved, then executed.
- **Pre-approval is mandatory** — executing an unapproved protocol is a data-integrity finding.
- Record **objective evidence**: actual readings, serial numbers, attached certs/screenshots — not "OK" alone.
- Contemporaneous, ALCOA+ recording: legible, attributable (initial/date each step), original or true copy, accurate.
- **Good Documentation Practice** for corrections: single-line cross-out, initial, date, reason; no obliteration, no pencil, no back-dating.
- "Expected result" is pre-printed; "Actual result" is filled at execution. A blank field is incomplete; use **N/A** with justification, never leave blank.
- Each deviation gets a unique number, an impact assessment, and a disposition (corrected & retested / accepted with justification / requirement change via change control) **before report approval**.
- The protocol and the executed record may be one document (pre-printed forms) or protocol + separate report; state which convention is used.

---

## 5. Equipment / System Workflows

### 5.1 Mechanical / Process Equipment (vessels, mixers, presses, fillers — mechanical layer)
Focus IQ on MoC certs, surface finish, weld/passivation records, utility connections, drawing as-built, and safety hardware presence.

### 5.2 Thermal / Sterilization Equipment (autoclaves, ovens, lyophilizers)
Add: pressure vessel certification, relief valve certs, chamber/jacket integrity, drain slope, sensor/RTD installation and calibration, condensate management hardware, door interlock installation. Verify probe ports and reference sensor locations are installed where the mapping/PQ will use them.

### 5.3 HVAC / Cleanroom / Utilities (PW/WFI, clean steam, compressed gases, EMS)
Add: filter installation (HEPA integrity testing often staged into OQ/PQ), ductwork as-built, terminal HEPA locations, sensor/transmitter installation, distribution loop slope/dead-leg verification (≤ ~3D where applicable), passivation/rouging baseline, point-of-use identification.

### 5.4 Automated / PLC- or SCADA-Controlled Equipment
Add: control panel installation, I/O wiring check (loop integrity per loop check sheets), network/cabling, controller and HMI hardware identification, firmware/software version capture, UPS/power conditioning. The computerized portions feed `06_CSV` — IQ here covers the **physical/infrastructure** install; software configuration verification is handled in the CSV stream.

### 5.5 Laboratory Instruments (HPLC, balances, particle counters)
Often executed via **vendor IQ** reviewed/approved by the user. Verify: instrument ID, modules/firmware, computer/CDS install, network, environmental conditions, accessories. Confirm vendor IQ scope meets your URS; supplement gaps with site IQ steps.

### 5.6 Pure Computerized Systems (LIMS/MES/eQMS/historian)
"IQ" becomes **infrastructure/installation qualification**: server/VM/cloud-tenant provisioning, OS/build version, application version, database, network, environment segregation (dev/test/prod), service accounts, time synchronization, backup agent installed. Drive via GAMP category in `06_CSV`; for SaaS, much of this is leveraged from supplier qualification + configuration verification.

### 5.7 Cryogenic / Cold-Chain Storage (LN₂ dewars, ULT freezers, controlled-temp units)
Add: tank/dewar identification and qualification history, sensor/probe installation and calibration (record probe IDs and locations to be used in mapping), alarm hardware installation, backup/redundant supply, fill/vent line integrity, and monitoring system version. Temperature **mapping** (distribution study) is an OQ/PQ activity, not IQ — IQ confirms the install and the sensors are in place and calibrated.

---

## 6. Common Pitfalls
- Executing before protocol approval, or before calibration of test instruments is confirmed.
- Recording "OK"/"Pass" with no attached objective evidence (serial numbers, certs, readings).
- Blurring IQ/OQ — running operating ranges under "IQ."
- Missing MoC or calibration certs at execution (closes as a deviation that delays OQ).
- Leaving fields blank instead of N/A-with-justification.
