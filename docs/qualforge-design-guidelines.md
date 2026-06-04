# QualForge — Design Guidelines

*A handoff reference for the design team. QualForge is a pharmaceutical equipment-qualification copilot: an agent drafts the qualification binder (URS, IQ, OQ, PQ, RTM, VSR) from an equipment brochure, and the documents are edited in-browser and **routed for sign-off like a DocuSign envelope** — signing one document unlocks the next. The interface must read as a precise, trustworthy instrument for a regulated industry, not a playful consumer app.*

Pair this document with the accompanying HTML mock, which implements every token and the hero sign→unlock motion below.

---

## 1. Design principles

1. **The document is the hero.** The qualification document is the product. Chrome recedes; the document canvas gets the light, the width, and the best typography. Everything else is in service of reading, editing, and signing it.
2. **Status is always visible; action is gated.** Every step of the workflow is visible to everyone at all times. What changes is what you can *act on*. Never hide steps to express that they're not ready — show them locked, with a clear reason ("unlocks after URS is signed").
3. **Locked by default, edit by intent.** In a regulated document most content is fixed — verified specs, generated structure, signed sections. Editable fields are the exception and must be visually obvious; locked content must look deliberately locked, not merely disabled.
4. **Every action is traceable.** Edits and signatures are events with an author and a timestamp. The audit feed is a first-class panel, not an afterthought — it is the product's proof of integrity.
5. **Calm precision over decoration.** Restraint signals trust. Hairlines over heavy borders, one confident accent over many, generous whitespace, exact alignment. The one place we spend delight is the **sign→unlock** moment.

---

## 2. Brand & tone

- **Personality:** exacting, calm, engineered, quietly confident. Think instrument panel and controlled document, not dashboard and marketing site.
- **Voice / microcopy:** plain, precise, active. "Approve & Sign." "Unlocks after URS is signed." "From verified spec — edit via change control." Avoid exclamation, hype, and cute empty-state jokes. Never imply the AI is the authority; the human signs.
- **Avoid:** generic SaaS gradients, purple-on-white, drop-shadow-heavy cards, playful illustration, emoji in-product.

---

## 3. Color system

A restrained "ink-and-paper" palette: warm-neutral surfaces, near-black ink, a single confident slate-blue accent, and a disciplined semantic status set. Define as CSS variables.

```css
:root {
  /* Surfaces (warm neutral) */
  --bg-app:        #F4F3EF;  /* app background */
  --surface:       #FFFFFF;  /* chrome cards, rails, panels */
  --paper:         #FBFAF7;  /* document canvas */

  /* Ink (text) */
  --ink:           #1C1B19;  /* primary text, document body */
  --ink-secondary: #565248;  /* secondary text */
  --ink-muted:     #8C8779;  /* labels, meta, placeholders */

  /* Lines */
  --hairline:      #E6E3DC;  /* default borders, dividers */
  --line-strong:   #D6D2C8;  /* input borders, emphasis dividers */

  /* Primary accent (deep slate blue) */
  --primary:       #2D4E78;
  --primary-hover: #243F63;
  --primary-tint:  #EDF1F7;  /* active row / selected bg */

  /* Status — always paired with an icon + label, never color alone */
  --locked-fg:  #5E5A50;  --locked-bg:  #F0EEE9;  /* gray   + lock        */
  --active-fg:  #2D4E78;  --active-bg:  #EDF1F7;  /* blue   + dot/active   */
  --prog-fg:    #8A5A12;  --prog-bg:    #FBF1DD;  /* amber  + in progress  */
  --await-fg:   #0E5F59;  --await-bg:   #E6F2F0;  /* teal   + pen / sign   */
  --signed-fg:  #246245;  --signed-bg:  #E7F1EA;  /* green  + check        */
  --return-fg:  #8F2E24;  --return-bg:  #F8E9E6;  /* red    + return       */

  /* Field tints (form-view editor) */
  --field-editable-bg:   #F5F7FB;  /* editable input fill (faint primary tint) */
  --field-editable-line: #C9D4E6;  /* editable input border */
}
```

**Usage rules**
- The slate-blue **primary** is for the active state, primary buttons, focus, and links — used sparingly. Do not introduce a second brand hue.
- **Status colors are functional, not decorative.** They appear only on badges, the step rail, the signature block, and result cells. Each status pairing meets ≥ 4.5:1 text-on-tint contrast.
- **Green = signed/approved, red = returned/rejected** only. Never use green/red for generic UI.
- Keep large fills neutral (paper/surface). Color is an accent, measured in square pixels.

---

## 4. Typography

The **IBM Plex** family, used in three roles. It reads engineered and precise, suits a regulated/technical context, and is freely available. (Load Sans, Mono, and Serif from Google Fonts.)

| Role | Family | Where |
|---|---|---|
| **UI / chrome** | IBM Plex Sans | Nav, labels, buttons, rail, badges, panels |
| **Identifiers / meta** | IBM Plex Mono | Document IDs (`URS-001`, `OQ-014`), statuses, timestamps, traceability, version/asset tags |
| **Document body** | IBM Plex Serif | The rendered document content and its headings — gives the canvas the gravitas of a controlled document |

Monospace for IDs is intentional: it signals traceability and makes IDs scannable in the RTM.

**Type scale — UI (IBM Plex Sans)**

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `ui-title` | 24 / 1.25 | 600 | Page / screen title |
| `ui-h2` | 18 / 1.30 | 600 | Panel & section headers |
| `ui-h3` | 15 / 1.35 | 600 | Sub-headers, card titles |
| `ui-body` | 14 / 1.55 | 400 | Default UI text |
| `ui-label` | 12.5 / 1.40 | 500 | Field labels, controls |
| `ui-micro` | 11.5 / 1.30 | 600 | Uppercase micro-labels, letter-spacing 0.04em |

**Type scale — Document (IBM Plex Serif) & IDs (IBM Plex Mono)**

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `doc-title` | 22 / 1.30 | 600 | Document title |
| `doc-h` | 16 / 1.40 | 600 | Document section headings |
| `doc-body` | 15 / 1.65 | 400 | Document paragraphs & field values |
| `mono-id` | 12 / 1.30 | 500 | IDs, badges, timestamps (Mono), letter-spacing 0.02em |

**Rules:** document content column max-width **760px** (~68–76 characters). Don't justify text. Don't use Plex Serif for UI chrome or Plex Sans for document body — the contrast between them is part of the system.

---

## 5. Spacing, grid & layout

- **Base unit 4px.** Spacing steps: 4, 8, 12, 16, 24, 32, 48.
- **Radii (small and precise):** inputs/buttons 6px; cards/panels 8px; document page 4px; badges 6px. Avoid pill shapes except small status dots.
- **Shadows (subtle):**
  - card/panel: `0 1px 2px rgba(0,0,0,.04), 0 1px 3px rgba(0,0,0,.05)`
  - document page (slightly lifted): `0 1px 3px rgba(0,0,0,.06), 0 10px 30px rgba(0,0,0,.04)`
  - modal: `0 12px 40px rgba(0,0,0,.18)`

### The primary screen — three-pane workspace

```
┌──────────────────────────────────────────────────────────────────────┐
│  Top bar (56–64px): QualForge · Sejong GRC-S Rotary Tablet Press · 2/6 │
├───────────────┬────────────────────────────────────┬──────────────────┤
│ Workflow rail │  Document canvas (form-view editor) │  Activity / audit│
│   ~300px      │   centered, content column 760px    │     ~320px       │
│ (fixed)       │   on --paper                         │  (collapsible)   │
│               │                                      │                  │
│ ● URS  Signed │   [ Document title ]                 │  10:42  RJ signed│
│ ● IQ   Active │   §1 Purpose …                       │         URS      │
│ ○ OQ   Locked │   editable / locked / generated …    │  10:39  RJ edited│
│ ○ PQ   Locked │   [ Approve & Sign ]                 │         IQ-utility│
│ ◇ RTM  Locked │                                      │                  │
│ ◇ VSR  Locked │                                      │                  │
└───────────────┴────────────────────────────────────┴──────────────────┘
```

- **Left — Workflow rail (~300px, fixed):** the six steps as a vertical stepper with status. The active step carries a 3px left accent bar in primary. Deferred nodes (DQ, CSV) render greyed below or inline, clearly "future."
- **Center — Document canvas:** the form-view editor on `--paper`, content centered in a 760px column with generous vertical rhythm. This pane owns the focus.
- **Right — Activity / audit feed (~320px, collapsible):** reverse-chronological events (edits, signatures) with mono timestamps. Also hosts document metadata (assignees / sign-off routing).
- **Top bar:** product mark, equipment context, and overall progress (`2 / 6 signed`) plus the primary action when a document is open.
- **Responsive:** desktop-first (validation work happens on desktop). Below ~1100px, collapse the audit panel to a toggle; below ~820px, stack rail-over-document. The mock is built desktop-first and degrades, not mobile-first.

---

## 6. Iconography

Lucide line icons, **18px**, **1.5px** stroke, inherit text color. Consistent stroke weight everywhere.

| Meaning | Icon |
|---|---|
| Locked | `lock` |
| Active / ready | `circle-dot` (or `play` in a circle) |
| In progress | `loader` / `circle-dashed` |
| Awaiting signature | `pen-line` |
| Signed / approved | `check-circle` |
| Returned / rejected | `undo-2` (+ `alert-triangle` for issues) |
| Document | `file-text` |
| Verified spec / locked field | `lock` (inline, 14px) |
| Audit / history | `history` |
| Citation / source | `link` / `quote` |

---

## 7. Components

For every interactive component define **default / hover / focus / active / disabled**. Focus is always a visible 2px primary ring with 2px offset.

### 7.1 Status badge
Small pill (radius 6px), `mono-id` 12px, **icon + label** (never color-only). Foreground/background per the status tokens. Examples: `🔒 Locked`, `● Active`, `✎ Awaiting signature`, `✓ Signed`.

### 7.2 Workflow step item (rail)
Row: step index (mono, muted) · document name (Sans 14/600) · status badge. A left connector line joins steps; the segment above a signed step is filled primary, segments below are hairline.

- **Locked:** muted name, `lock` icon, secondary line "unlocks after URS is signed." Background `--surface`.
- **Active:** 3px left accent bar (primary); background `--active-bg`; name in ink.
- **In progress / Awaiting signature:** respective status badge; name in ink.
- **Signed:** `check-circle` in `--signed-fg`; name in ink-secondary; connector segment above turns primary/green.
- **Returned:** red badge; name in ink.
- **Hover (actionable rows only):** background lightens; cursor pointer. Locked rows are not clickable (show tooltip on hover).

### 7.3 Document field (the form-view language)
The four field classes must be **instantly distinguishable**:

| Class | Visual | Affordance |
|---|---|---|
| `editable` | Inline input on `--field-editable-bg` with 1px `--field-editable-line`, radius 6px; label above in `ui-micro` muted | Focus: primary ring + border; tiny `pencil` glyph on hover at right |
| `locked-from-spec` | Value rendered inline in document serif, with a 14px `lock` glyph and a dotted underline in `--ink-muted` | Hover tooltip: "From verified spec — edit via change control." Not focusable as an input |
| `system-generated` | Plain document serif body, read-only; a faint left margin tick marks generated regions | Hover reveals a subtle "edit / regenerate" affordance |
| `signature` | See 7.4 | — |

Principle: an editable field looks like something you can type into; a locked field looks like finished document text with a lock; generated narrative looks like prose. No ambiguous in-between.

### 7.4 Signature block & modal
- **Signature block (in document):** a bordered block (radius 6px) spanning the column, with role label (`mono-id`), signer name field, and a **Sign** tag.
  - *Awaiting:* teal outline (`--await-fg`), `pen-line` icon, "Sign here."
  - *Signed:* green outline (`--signed-fg`), `check-circle`, shows the signer name + role + timestamp (`mono-id`).
- **Approve & Sign (primary button)** opens the **Signature modal:** title "Approve & Sign — [Document]", signer name + role (prefilled), a typed-signature input ("Adopt and sign"), an attestation line ("By signing, I approve this document; the next step will be activated."), and a primary **Sign** button. On confirm, run the sign→unlock motion (§8).

### 7.5 Buttons
- **Primary:** filled `--primary`, white text, Sans 14/600, height 38px, radius 6px; hover `--primary-hover`; focus ring; disabled 40% opacity, no shadow.
- **Secondary:** `--surface` bg, 1px `--line-strong`, ink text.
- **Tertiary / ghost:** text only, primary on hover.

### 7.6 Activity (audit) feed item
`mono-id` timestamp (muted) · small status/action icon · actor + action in Sans 14 ("RJ Bora signed **URS**"). Hairline separators; newest on top. Signatures get a `check-circle`; edits get a `pencil`.

### 7.7 Progress indicator
Top-bar `mono-id` count (`2 / 6 signed`) optionally with a slim 6-segment bar; signed segments green, current primary, remaining hairline.

### 7.8 Role chip
Circular initials avatar (28px), Sans 12/600, neutral fill; used for assignees / sign-off routing in the right panel.

---

## 8. Motion — the sign→unlock moment (hero)

This is the one place to spend delight. Keep everything else nearly invisible. **Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` for settles; 120–180ms for micro, 200–250ms for transitions.

**Choreography on Approve & Sign confirm (~500ms total, staggered):**
1. **Signature block (0ms):** border transitions teal→green (200ms); a `check-circle` scales/draws in (250ms ease-out); name + timestamp fade in (`mono-id`).
2. **Current step badge (~80ms):** cross-fades from its state to **Signed** (180ms); connector segment above fills primary→green downward (240ms).
3. **Next step unlock (~160ms):** `lock` icon fades out; row background transitions `--surface`→`--active-bg`; the 3px left accent bar grows in height 0→100% (240ms); badge cross-fades **Locked→Active**; one gentle scale pulse (1 → 1.02 → 1, 260ms).
4. Audit feed prepends the signature event (slide+fade, 200ms); progress count ticks up.

**Other motion:** button hover 120ms; field focus ring 120ms; rail row hover 100ms; modal in 180ms (scale 0.98→1 + fade). **Always honor `prefers-reduced-motion: reduce`** — drop transforms/animations and apply state changes instantly.

---

## 9. States

- **Locked document (opened):** show the document dimmed/blurred behind a centered lock card: `lock` icon, "Unlocks after **URS** is signed," and the responsible signer/role. No editable affordances.
- **Generating / loading:** skeleton shimmer lines in the document column while the agent drafts; the rail step shows **In progress** ("Drafting…").
- **Empty (pre-intake):** a calm canvas with a single prompt to start ("Tell us what equipment you received").
- **Returned:** the document shows a red banner with the reviewer's note; the step badge is **Returned**; downstream steps re-lock until it's re-signed.

---

## 10. Accessibility

- **Contrast:** document ink on paper ≥ 12:1; muted text ≥ 4.5:1; every status text-on-tint ≥ 4.5:1 (the token pairs are chosen to pass).
- **Never color-only:** status always carries an icon **and** a text label.
- **Focus:** visible 2px `--primary` ring, 2px offset, on every interactive element.
- **Keyboard:** rail steps and document fields are tabbable in reading order; the signature modal traps focus and closes on Esc; Enter signs only from the modal's Sign button (never accidental).
- **Targets:** ≥ 36px hit area.
- **Motion:** respect `prefers-reduced-motion`.
- **Semantics:** status conveyed via `aria-label` / `aria-current` on rail steps; locked fields `readonly`/`aria-disabled` with an accessible explanation.

---

## 11. Screen inventory (for design)

1. **Equipment intake** — single calm input; activity + manufacturer/model.
2. **Spec-verification gate** — extracted spec fields with **source citations**, each confirm / edit / mark-unknown, then **Lock specs**.
3. **Gap elicitation** — short form for fields the brochure can't supply.
4. **Document workspace (primary)** — the three-pane layout: workflow rail · form-view editor · audit feed. Most design effort lives here.
5. **Signature modal** — overlay for Approve & Sign.
6. **Supporting states** — locked-document, generating/skeleton, returned, empty.

> Build order for the design team: start with the **workspace** (rail + form-view field language + signature block) and the **sign→unlock motion** — they define the product. The intake / verification / gap screens are simpler wizard steps that inherit the same tokens.
