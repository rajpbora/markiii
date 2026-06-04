import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, hasAnthropicEnv, MODEL_FAST } from "../clients/anthropic";
import type { DocumentContent, GeneratedDocId } from "../schemas/document";
import type { UrsDocument } from "../schemas/urs";
import type { QualificationProtocol } from "../schemas/testScript";
import type { RtmCoverage, RtmDocument } from "../schemas/rtm";
import type { VsrDocument } from "../schemas/vsr";
import {
  buildComplianceJsonSchema,
  validateComplianceReview,
  type ComplianceReview,
} from "../schemas/compliance";

// The compliance reviewer (M7; CLAUDE.md M7 + playbook). Given a generated document, it
// produces a required-items checklist (present / missing / needs SME review) mapped to
// GAMP 5 / ASTM E2500-25 / EU GMP Annex 15, plus a short regulatory-notes panel that
// flags 21 CFR Part 11 for the deferred control-system/CSV work.
//
// Same machinery as the drafter (lib/agents/drafter.ts): a forced single `emit_review`
// tool call on MODEL_FAST under a hard wall-clock budget, validated on our side, with a
// cached fixture write-through (live) / read (no key or error) so the demo runs offline
// (golden rule #7). The reviewer NEVER invents requirements — it judges only the supplied
// document (golden rule #6); the rubric of what the standards expect lives in the prompt.

export interface ReviewContext {
  docId: GeneratedDocId;
  content: DocumentContent;
  coverage?: RtmCoverage; // RTM coverage roll-up — grounds the RTM/VSR review
}

export interface ReviewResult {
  review: ComplianceReview;
  source: "live" | "fixture";
  model: string;
}

const LIVE_BUDGET_MS = 45_000; // a fast Sonnet checklist pass
const fixturePath = (docId: GeneratedDocId) =>
  join(process.cwd(), "data", "fixtures", `sejong-${docId}-review.json`);

// ── Prompt building ────────────────────────────────────────────────────────────────

/** Per-document rubric: the structural expectations the standards place on each doc type. */
const RUBRIC: Record<GeneratedDocId, string> = {
  urs: `URS rubric (GAMP 5 §D / ASTM E2500-25 / EU GMP Annex 15 §3, 21 CFR 211.63):
- Purpose & scope and a system description are present.
- Requirements are discrete, each with a stable ID, a category, a criticality, and a source citation.
- Critical requirements are identified (they drive downstream QRM and verification).
- The category coverage is sensible for the equipment (operational, functional, performance, safety/EHS, materials, utilities/environment, regulatory & data integrity, documentation/training, acceptance).
- Acceptance criteria requirements exist.
- Any requirement whose value is a [GAP: …] / [NEEDS SME REVIEW] marker is flagged needs_sme_review.`,
  iq: `IQ rubric (GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 §3 installation qualification):
- Objective, scope, prerequisites and references are present.
- System identification (manufacturer, model, serial, asset tag) is recorded; missing serial/asset are flagged needs_sme_review.
- It is an EXECUTABLE TEST SCRIPT: each test case has a method, an objective acceptance criterion, an expected result, and traces to URS requirement IDs (urs_trace).
- Execution columns (actual/pass-fail/performed-by/date) are blank at draft.
- A deviation log and pre/post approval blocks are attached.`,
  oq: `OQ rubric (GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 operational qualification):
- Objective, scope, prerequisite (IQ complete), references present.
- Executable test script challenging the operating ranges (limits), each case with method + objective acceptance criterion, tracing to the URS.
- Execution columns blank; deviation log + approval blocks attached.`,
  pq: `PQ rubric (GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 performance qualification):
- Objective, scope, prerequisite (OQ complete), references present.
- Executable test script verifying consistent product under production conditions; acceptance criteria tied to product spec/USP (a [GAP: …] marker where the site recipe/spec is required → needs_sme_review).
- Each case traces to the URS; execution columns blank; deviation log + approval blocks attached.`,
  rtm: `RTM rubric (GAMP 5 / ASTM E2500-25 traceability; EU GMP Annex 15 §3):
- Every URS requirement appears as a row.
- Each row links its requirement to a spec ref and to the verifying IQ/OQ/PQ test cases.
- Trace status is set; ALL critical requirements should be traced (untraced criticals → missing).
- DQ and CSV columns are reserved/labelled deferred (modeled only).`,
  vsr: `VSR rubric (GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 §6 reporting):
- Scope, activity summary, deviations statement, an RTM coverage statement, outstanding items, and a release recommendation are present.
- The release recommendation is CONDITIONAL while protocols are unexecuted or gaps remain (an unconditional release at draft → needs_sme_review).
- Outstanding items carry the open [GAP: …] / [NEEDS SME REVIEW] markers.
- An approval block is attached.`,
};

const SYSTEM_PREAMBLE = `You are a pharmaceutical validation QA reviewer performing a compliance review of a single qualification document. You map the document against the structural expectations of GAMP 5 (2nd Edition, 2022), ASTM E2500-25, and EU GMP Annex 15, and (for control-system / data-integrity scope) 21 CFR Part 11.

Hard rules:
- Judge ONLY the supplied document. Do NOT invent requirements the standards do not impose, and do NOT mark something present unless the document actually contains it.
- For each checked item, set status to present / missing / needs_sme_review, give a short factual detail drawn from the document, and cite the relevant clause in reference (e.g. "GAMP 5 §D7", "ASTM E2500-25 §7.3", "EU GMP Annex 15 §3.5").
- Anything carrying a [GAP: …] or [NEEDS SME REVIEW] marker is needs_sme_review.
- In regulatory_notes, give 2–4 sentences on overall posture and explicitly flag 21 CFR Part 11 (electronic records / signatures, audit trail) for the deferred control-system (DQ) and computerised-system validation (CSV) work that this MVP models but does not yet generate.
- Call the emit_review tool exactly once with the structured review. Do not write prose outside the tool.`;

/** A compact, lossless-enough serialization of the document for the reviewer to judge. */
function contentBlock(ctx: ReviewContext): string {
  const c = ctx.content;
  if (c.kind === "urs") {
    const u = c as UrsDocument & { kind: "urs" };
    const reqs = u.requirements
      .map((r) => `  ${r.id} [${r.category}/${r.criticality}] ${r.text}  (src: ${r.source})`)
      .join("\n");
    return [
      `Document: URS — "${u.title}"`,
      `Purpose: ${u.purpose || "(none)"}`,
      `System description: ${u.system_description || "(none)"}`,
      `Requirements (${u.requirements.length}):`,
      reqs || "  (none)",
    ].join("\n");
  }
  if (c.kind === "protocol") {
    const p = c as QualificationProtocol & { kind: "protocol" };
    const cases = p.test_cases
      .map(
        (t) =>
          `  ${t.id}: step="${t.test_step}" method="${t.method}" accept="${t.acceptance_criteria}" trace=[${t.urs_trace.join(", ")}] (src: ${t.source})`,
      )
      .join("\n");
    const sid = p.system_identification;
    return [
      `Document: ${p.doc_id.toUpperCase()} protocol — "${p.title}"`,
      `Objective: ${p.objective || "(none)"}`,
      `Scope: ${p.scope || "(none)"}`,
      `Prerequisites: ${p.prerequisites || "(none)"}`,
      `References: ${p.references.join("; ") || "(none)"}`,
      `System ID: manufacturer=${sid.manufacturer} model=${sid.model} serial=${sid.serial} asset=${sid.asset_tag}`,
      `Test cases (${p.test_cases.length}):`,
      cases || "  (none)",
      `Deviation log rows: ${p.deviation_log.length}; pre-approval roles: ${p.pre_approval.map((a) => a.role).join(", ")}; post-approval roles: ${p.post_approval.map((a) => a.role).join(", ")}`,
    ].join("\n");
  }
  if (c.kind === "rtm") {
    const r = c as RtmDocument & { kind: "rtm" };
    const cov = r.coverage;
    const rows = r.rows
      .map(
        (row) =>
          `  ${row.urs_id} [${row.criticality}] status=${row.status} iq=[${row.iq_refs.join(",")}] oq=[${row.oq_refs.join(",")}] pq=[${row.pq_refs.join(",")}]`,
      )
      .join("\n");
    return [
      `Document: RTM — "${r.title}" (derived)`,
      `Coverage: critical traced ${cov.critical_traced}/${cov.critical_total}; non-critical ${cov.noncritical_traced}/${cov.noncritical_total}; all critical traced=${cov.all_critical_traced}; untraced=[${cov.untraced.join(", ")}]`,
      `Rows (${r.rows.length}):`,
      rows || "  (none)",
    ].join("\n");
  }
  // vsr
  const v = c as VsrDocument & { kind: "vsr" };
  const covLine = ctx.coverage
    ? `RTM coverage facts: critical traced ${ctx.coverage.critical_traced}/${ctx.coverage.critical_total}; all critical traced=${ctx.coverage.all_critical_traced}; untraced=[${ctx.coverage.untraced.join(", ")}]`
    : "RTM coverage facts: (not supplied)";
  return [
    `Document: VSR — "${v.title}" (terminal)`,
    `Scope: ${v.scope || "(none)"}`,
    `Activity summary: ${v.activity_summary || "(none)"}`,
    `Deviations: ${v.deviations || "(none)"}`,
    `RTM coverage statement: ${v.rtm_coverage_statement || "(none)"}`,
    `Outstanding items: ${v.outstanding_items.join(" | ") || "(none)"}`,
    `Release recommendation: ${v.release_recommendation || "(none)"}`,
    `Approval roles: ${v.approval.map((a) => a.role).join(", ")}`,
    covLine,
  ].join("\n");
}

function systemPrompt(docId: GeneratedDocId): string {
  return `${SYSTEM_PREAMBLE}\n\n${RUBRIC[docId]}`;
}

function userPrompt(ctx: ReviewContext): string {
  return `Review this document against the rubric. Produce the required-items checklist and the regulatory-notes panel.\n\n${contentBlock(ctx)}`;
}

// ── Fixture fallback (golden rule #7) ───────────────────────────────────────────────

async function loadReviewFixture(docId: GeneratedDocId): Promise<ComplianceReview | null> {
  try {
    const raw = await readFile(fixturePath(docId), "utf8");
    const parsed = JSON.parse(raw) as { review?: unknown };
    return validateComplianceReview(docId, parsed.review ?? parsed);
  } catch {
    return null;
  }
}

async function writeReviewFixture(review: ComplianceReview): Promise<void> {
  await mkdir(join(process.cwd(), "data", "fixtures"), { recursive: true });
  await writeFile(
    fixturePath(review.docId),
    JSON.stringify({ docId: review.docId, review }, null, 2) + "\n",
    "utf8",
  );
}

// ── Live review ──────────────────────────────────────────────────────────────────────

function findEmitInput(content: Anthropic.ContentBlock[]): unknown | null {
  for (const block of content) {
    if (block.type === "tool_use" && block.name === "emit_review") return block.input;
  }
  return null;
}

async function liveReview(
  ctx: ReviewContext,
  signal: AbortSignal,
): Promise<ComplianceReview | null> {
  const client = getAnthropic();
  const tool: Anthropic.Tool = {
    name: "emit_review",
    description: "Return the structured compliance review.",
    input_schema: buildComplianceJsonSchema() as Anthropic.Tool.InputSchema,
  };

  const res = await client.messages.create(
    {
      model: MODEL_FAST,
      max_tokens: 4096,
      system: [
        { type: "text", text: systemPrompt(ctx.docId), cache_control: { type: "ephemeral" } },
      ],
      tools: [tool],
      tool_choice: { type: "tool", name: "emit_review" },
      messages: [{ role: "user", content: userPrompt(ctx) }],
    },
    { signal },
  );

  const emitted = findEmitInput(res.content);
  if (!emitted) return null;
  const review = validateComplianceReview(ctx.docId, emitted);
  await writeReviewFixture(review).catch(() => {});
  return review;
}

/**
 * Review one document. Live attempt under a hard wall-clock budget; on no key / timeout /
 * error / empty-tool-call, fall back to the cached fixture so the demo always completes.
 */
export async function reviewDocument(ctx: ReviewContext): Promise<ReviewResult> {
  if (!hasAnthropicEnv()) {
    const fx = await loadReviewFixture(ctx.docId);
    if (fx) return { review: fx, source: "fixture", model: MODEL_FAST };
    throw new Error(`reviewDocument: no API key and no fixture for "${ctx.docId}".`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LIVE_BUDGET_MS);
  try {
    const live = await liveReview(ctx, controller.signal);
    if (live) return { review: live, source: "live", model: MODEL_FAST };
  } catch {
    // aborted / network / parse error — fall through to the fixture
  } finally {
    clearTimeout(timer);
  }

  const fx = await loadReviewFixture(ctx.docId);
  if (fx) return { review: fx, source: "fixture", model: MODEL_FAST };
  throw new Error(`reviewDocument: live review failed and no fixture for "${ctx.docId}".`);
}
