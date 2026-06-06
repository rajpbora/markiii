# Standard Operating Procedure (SOP) — Template & Authoring Guide

**Document type:** Controlled instructional procedure
**Lifecycle position:** Required *before* PQ (operations are run per approved SOPs) and for the operational life of the system. Issued, trained, and revised under document control.
**Purpose:** To ensure a task is performed **consistently, correctly, and compliantly** by any trained person, every time.
**Owner:** Process/area owner (QA approves; trained users execute).

---

## 1. What an SOP Is

An SOP is a controlled document that prescribes **the one correct way** to perform a routine activity. It must be unambiguous enough that any trained, qualified person produces the same outcome. SOPs are not background or theory documents — they instruct.

A good SOP is **clear, complete, current, and followed**. If reality differs from the SOP, one of them is wrong — fix the SOP under change control or fix the practice; never let them silently diverge (a top inspection finding).

---

## 2. Standard Section Set

### 2.0 Header / Footer (on every page)
- Company/site, SOP title, **SOP number**, **version/revision**, effective date, page X of Y.
- Footer typically repeats doc number + version for traceability of loose pages.

### 2.1 Purpose
One or two sentences: what the procedure achieves and why.

### 2.2 Scope
What/who/where it applies to — and explicit exclusions. Define boundaries with related SOPs.

### 2.3 Responsibilities
Who does what (by role, not name): operators, supervisors, QA, maintenance.

### 2.4 Definitions & Acronyms
Plain-language definitions of terms used in the procedure.

### 2.5 Materials, Equipment & Systems
Equipment, instruments, consumables, software, forms/logbooks required.

### 2.6 Safety / EHS & PPE
Hazards, required PPE, lockout/tagout, spill/emergency references. Place this **before** the procedure so it's read first.

### 2.7 Prerequisites
Conditions to satisfy before starting (e.g., equipment qualified/calibrated in date, line cleared, materials verified).

### 2.8 Procedure (the body)
Numbered, sequential, single-action steps. Decision points and branches explicit. Critical parameters in **bold** or boxed. Reference associated records/forms at the point of use.

### 2.9 Records / Forms / Data
What is recorded, on which form/logbook/system, retention, and review/approval of the record.

### 2.10 References
Related SOPs, regulations, manuals, validation documents.

### 2.11 Attachments / Appendices
Forms, flowcharts, diagrams, checklists.

### 2.12 Revision History
Version, date, summary of change, author/approver, change-control reference.

---

## 3. Writing Style Rules

SOP writing is a distinct style — **imperative, active, present tense, one action per step.**

| Rule | Do | Don't |
|---|---|---|
| Imperative mood | "**Press** the START button." | "The operator should press START." |
| Active voice | "**Record** the temperature." | "The temperature is to be recorded." |
| One action per step | Split multi-action steps | "Open the valve, start the pump, and log the reading." |
| Concrete & specific | "Set temperature to **37 °C**." | "Set an appropriate temperature." |
| Define the decision | "**If** pressure > 2.0 bar, **then** go to Step 12." | "Adjust if needed." |
| Sequential numbering | 1, 2, 3... with sub-steps 3.1, 3.2 | unnumbered paragraphs |
| Consistent terminology | Same name for the same thing throughout | switching "tank"/"vessel"/"reactor" |

**Additional rules:**
- Write for the **least-experienced trained user**, not the SME.
- **Flag critical steps** (safety, quality, data-integrity) visually and state the consequence/limit.
- Keep steps in **chronological order** as actually performed.
- Use diagrams/screenshots/flowcharts where they reduce ambiguity.
- Reference forms/logbooks **at the step** where data is recorded (supports contemporaneous, ALCOA+ recording).
- Avoid vague qualifiers (*appropriate, sufficient, as needed, periodically*) — replace with concrete values, frequencies, and criteria.
- Don't bury instructions in narrative; if it must be done, it's a numbered step.

---

## 4. Equipment / System Workflow Notes

The structure is universal; emphasis shifts by what the SOP governs.

### 4.1 Equipment Operation SOPs
Step-by-step start-up, operation, normal/abnormal shutdown, mode changes; reference setpoints to the qualified ranges (OQ); record CPPs to the batch record/logbook.

### 4.2 Cleaning / CIP / Changeover SOPs
Pre-cleaning, cleaning agents/concentrations/contact times, rinse, acceptance (visual + analytical), dirty/clean hold times, status labeling; tie to cleaning validation.

### 4.3 Calibration / Maintenance / PM SOPs
Frequency, standards used (traceable), acceptance/tolerance, as-found/as-left recording, out-of-tolerance handling and impact assessment, labeling and due-date management.

### 4.4 Computerized System SOPs
Distinct SOPs for: user access administration, backup & verified restore, disaster recovery/business continuity, **audit-trail review**, change control, periodic review, incident/problem handling, data migration/archival. These operationalize the controls validated in `06_CSV`; data-integrity and Part 11/Annex 11 emphasis throughout.

### 4.5 Quality-System / Process SOPs
(Deviation management, change control, CAPA, batch release, OOS.) Heavy on decision branches, timelines, roles, and escalation; flowcharts strongly recommended.

### 4.6 Environmental / Utility Monitoring SOPs
Sampling locations/frequency, methods, alert/action limits, excursion response and escalation, trending obligations.

---

## 5. Lifecycle & Control
1. Draft by process owner/SME → cross-functional + QA review for clarity and compliance.
2. Approve and assign SOP number/version under document control.
3. **Train** affected staff before effective date; training documented; effective date set after training.
4. Make the current version available at point of use; retrieve/destroy superseded copies (no shadow versions).
5. Periodic review (e.g., every 2–3 years per site policy) and event-driven revision under change control.
6. Each revision updates the revision history and re-triggers training where the change is material.

---

## 6. Common Pitfalls
- Writing background/theory instead of instructions; multi-action steps; passive voice.
- Vague qualifiers with no concrete value or frequency.
- SOP not matching actual practice (the divergence finding).
- Critical/safety steps not flagged or missing the consequence/limit.
- Forms referenced only at the end instead of at the step (undermines contemporaneous recording).
- Superseded copies left in circulation; no evidence of training before effective date.
