import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasNebiusEnv, NEBIUS_MODEL_DRAFT, nebiusToolCall } from "../clients/nebius";
import {
  EQUIPMENT_SPEC_FIELDS,
  type EquipmentSpec,
  type SourceRef,
} from "../schemas/equipmentSpec";
import { GAP_FIELDS } from "../schemas/gaps";
import type { QualificationProfile } from "../schemas/qualificationProfile";
import type { DocId } from "./rulebook.types";
import {
  type GeneratedDocId,
  type GeneratedDocument,
  type DocumentContent,
} from "../schemas/document";

// The documents the LLM drafter produces. The RTM is excluded — it is DERIVED in code
// (lib/agents/rtm.ts), never drafted (golden rule #4).
export type DraftableDocId = Exclude<GeneratedDocId, "rtm">;
import { loadDocTemplate, templateBlock } from "./templates";
import { buildUrsJsonSchema, validateUrs, type UrsDocument } from "../schemas/urs";
import { buildIqJsonSchema, IQ_TEST_ITEMS } from "../schemas/iq";
import { buildOqJsonSchema, OQ_TEST_ITEMS } from "../schemas/oq";
import { buildPqJsonSchema, PQ_TEST_ITEMS } from "../schemas/pq";
import { buildVsrJsonSchema, validateVsr } from "../schemas/vsr";
import { validateProtocol, type QualificationProtocol } from "../schemas/testScript";
import type { RtmDocument } from "../schemas/rtm";
import {
  ursEditabilityMap,
  protocolEditabilityMap,
  vsrEditabilityMap,
  type FieldEditabilityMap,
} from "../schemas/fieldEditability";

// Per-document drafting (playbook §7 step 5; CLAUDE.md M4). Given the locked
// EquipmentSpec + gap inputs + the upstream documents, draft the next document in the
// dependency chain (URS → IQ → OQ → PQ). Same shape as discoverer.ts: a forced
// `emit_document` tool call under a hard wall-clock budget, validated on our side, with
// a cached fixture write-through (live success) / read (no key or error) so the demo
// runs offline (golden rule #7). Uses NEBIUS_MODEL_DRAFT.

export interface DraftContext {
  spec: EquipmentSpec;
  sourceRefs: SourceRef[];
  gaps: { answers: Record<string, string>; na: Record<string, boolean> };
  upstream: {
    urs?: UrsDocument;
    iq?: QualificationProtocol;
    oq?: QualificationProtocol;
    pq?: QualificationProtocol;
    rtm?: RtmDocument;
  };
  /**
   * Per-equipment profile (lib/schemas/qualificationProfile.ts). When present, its
   * spec_fields / gap_questions / iq_items / oq_items / pq_items drive the prompts;
   * otherwise the hardcoded tablet-press defaults are used as fallback.
   */
  profile?: QualificationProfile;
  /**
   * Whether the committed `sejong-*` offline fixtures may be served as a fallback.
   * TRUE only for the seeded Sejong demo — never for other equipment (a tablet-press
   * fixture must not stand in for a lyophilizer). Set by generateRun.ts.
   */
  allowFixture?: boolean;
}

const LIVE_BUDGET_MS = 90_000; // opus drafting is slower than extraction
const fixturePath = (docId: DraftableDocId) =>
  join(process.cwd(), "data", "fixtures", `sejong-${docId}.json`);

// ── Prompt building ────────────────────────────────────────────────────────────────

/** A compact, brochure-cited dump of the spec — only the fields that are actually known. */
function specBlock(
  spec: EquipmentSpec,
  refs: SourceRef[],
  profile?: QualificationProfile,
): string {
  const refByField = new Map(refs.map((r) => [r.field, r]));
  const lines: string[] = [];
  for (const f of profile?.spec_fields ?? EQUIPMENT_SPEC_FIELDS) {
    const v = spec[f.key];
    if (v === null || v === undefined || v === "") continue;
    const ref = refByField.get(f.key);
    const cite = ref ? ` <source: brochure p.${ref.page ?? "?"}>` : "";
    lines.push(`- ${f.label}${f.unit ? ` (${f.unit})` : ""}: ${v}${cite}`);
  }
  return lines.join("\n");
}

/** Site/operational gap inputs this document consumes; empty/N-A surface as [GAP: …]. */
function gapBlock(
  docId: DraftableDocId,
  gaps: DraftContext["gaps"],
  profile?: QualificationProfile,
): string {
  const lines: string[] = [];
  for (const f of profile?.gap_questions ?? GAP_FIELDS) {
    if (!f.consumedBy.includes(docId as DocId)) continue;
    const na = gaps.na[f.key];
    const ans = (gaps.answers[f.key] ?? "").trim();
    if (na || !ans) {
      lines.push(`- ${f.label}: [GAP: ${f.key}] — flag for SME, do not invent a value`);
    } else {
      lines.push(`- ${f.label}: ${ans}`);
    }
  }
  return lines.length ? lines.join("\n") : "(no site inputs apply to this document)";
}

/** URS requirement IDs + text, so downstream test cases can populate urs_trace. */
function ursTraceBlock(urs?: UrsDocument): string {
  if (!urs) return "";
  return (
    "\n\nURS requirements to trace your test cases against (use these exact IDs in urs_trace):\n" +
    urs.requirements.map((r) => `- ${r.id} [${r.criticality}] ${r.text}`).join("\n")
  );
}

const GAP_RE = /\[GAP:[^\]]*\]|\[NEEDS SME REVIEW\]/gi;

/** Harvest the unique gap markers carried in the upstream documents' source fields. */
function collectGapMarkers(ctx: DraftContext): string[] {
  const sources: string[] = [];
  ctx.upstream.urs?.requirements.forEach((r) => sources.push(r.source));
  for (const p of [ctx.upstream.iq, ctx.upstream.oq, ctx.upstream.pq]) {
    p?.test_cases.forEach((tc) => sources.push(tc.source));
    p?.system_identification &&
      sources.push(p.system_identification.serial, p.system_identification.asset_tag);
  }
  const found = new Set<string>();
  for (const s of sources) {
    const m = s.match(GAP_RE);
    if (m) m.forEach((g) => found.add(g));
  }
  return [...found];
}

/** A compact, code-derived facts block the VSR narrative must be grounded on. */
function vsrFactsBlock(ctx: DraftContext): string {
  const { urs, iq, oq, pq, rtm } = ctx.upstream;
  const cov = rtm?.coverage;
  const lines = [
    `- URS requirements: ${urs?.requirements.length ?? 0}`,
    `- IQ test cases: ${iq?.test_cases.length ?? 0}`,
    `- OQ test cases: ${oq?.test_cases.length ?? 0}`,
    `- PQ test cases: ${pq?.test_cases.length ?? 0}`,
  ];
  if (cov) {
    lines.push(
      `- RTM coverage — critical requirements traced: ${cov.critical_traced}/${cov.critical_total}; non-critical: ${cov.noncritical_traced}/${cov.noncritical_total}`,
      `- All critical requirements traced: ${cov.all_critical_traced ? "YES" : "NO"}`,
      cov.untraced.length
        ? `- Untraced requirement IDs: ${cov.untraced.join(", ")}`
        : `- Untraced requirement IDs: none`,
    );
  }
  const gaps = collectGapMarkers(ctx);
  lines.push(
    gaps.length
      ? `- Open gap markers (carry verbatim into outstanding_items): ${gaps.join(", ")}`
      : `- Open gap markers: none`,
  );
  return lines.join("\n");
}

const BASE_RULES = `Hard rules (regulatory drafting aid — a human SME reviews and signs):
- Ground every statement in the supplied spec or gap inputs. NEVER invent a specification or a requirement.
- Cite each field: <source: brochure p.X> for spec-derived content, or the relevant regulation, e.g. <source: 21 CFR 211.63> (equipment design/size/location), <source: 21 CFR 211.68> (automatic equipment), or a GAMP 5 / ASTM E2500-25 / EU GMP Annex 15 reference for structure.
- When a needed value is a [GAP: …] input, write the requirement/test but put the [GAP: …] marker where the value belongs — never fabricate it. Use [NEEDS SME REVIEW] for anything you are unsure of.
- Call the emit_document tool exactly once with the structured document. Do not write prose outside the tool.`;

interface DocConfig {
  template: string;
  schema: () => object;
  system: (ctx: DraftContext) => string;
  user: (ctx: DraftContext) => string;
  build: (raw: unknown) => GeneratedDocument["content"];
  editability: (content: DocumentContent) => FieldEditabilityMap;
}

const DOC_CONFIG: Record<DraftableDocId, DocConfig> = {
  urs: {
    template: "URS_V1",
    schema: buildUrsJsonSchema,
    system: () =>
      `You are a validation engineer drafting a User Requirement Specification (URS) for newly received pharmaceutical manufacturing equipment, per GAMP 5 (2nd Ed), ASTM E2500-25, EU GMP Annex 15 and 21 CFR 210/211.

The URS is the parent document. Emit discrete requirements, each tagged with: a category (one of the URS sections), a criticality (Critical drives downstream QRM and verification), and a source citation. Cover operational, functional (output/capacity, compression force, turret speed, tooling, AWC, HMI/recipe/data), performance, safety & EHS, materials of construction, utilities & environment, regulatory & data integrity, documentation & training, and acceptance.

${BASE_RULES}`,
    user: (ctx) =>
      `Locked equipment spec (single source of truth):\n${specBlock(ctx.spec, ctx.sourceRefs, ctx.profile)}\n\nSite & operational inputs:\n${gapBlock("urs", ctx.gaps, ctx.profile)}\n\nDraft the URS now.`,
    build: (raw) => ({ kind: "urs", ...validateUrs(raw) }),
    editability: (content) =>
      content.kind === "urs" ? ursEditabilityMap(content) : [],
  },
  iq: {
    template: "IQ_V1",
    schema: buildIqJsonSchema,
    system: (ctx) =>
      `You are a validation engineer drafting an Installation Qualification (IQ) protocol per GAMP 5, ASTM E2500-25 and EU GMP Annex 15. The IQ is an EXECUTABLE TEST SCRIPT (a table of test cases), not prose. It verifies correct installation, utilities, documentation and components. Cover: ${(ctx.profile?.iq_items?.length ? ctx.profile.iq_items : IQ_TEST_ITEMS).join("; ")}. Each test case must have a clear method and an objective acceptance criterion, and trace to the URS requirements it verifies. Leave the execution columns blank.

${BASE_RULES}`,
    user: (ctx) =>
      `Locked equipment spec:\n${specBlock(ctx.spec, ctx.sourceRefs, ctx.profile)}\n\nSite & operational inputs:\n${gapBlock("iq", ctx.gaps, ctx.profile)}${ursTraceBlock(ctx.upstream.urs)}\n\nDraft the IQ test script now.`,
    build: (raw) => ({ kind: "protocol", ...validateProtocol("iq", raw) }),
    editability: (content) =>
      content.kind === "protocol" ? protocolEditabilityMap(content) : [],
  },
  oq: {
    template: "OQ_V1",
    schema: buildOqJsonSchema,
    system: (ctx) =>
      `You are a validation engineer drafting an Operational Qualification (OQ) protocol per GAMP 5, ASTM E2500-25 and EU GMP Annex 15. The OQ is an EXECUTABLE TEST SCRIPT verifying functionality across the full operating range, including limits. Prerequisite: IQ complete. Cover: ${(ctx.profile?.oq_items?.length ? ctx.profile.oq_items : OQ_TEST_ITEMS).join("; ")}. Challenge the documented ranges (turret speed min–max, pre/main compression across range, fill depth). Trace each case to the URS. Leave the execution columns blank.

${BASE_RULES}`,
    user: (ctx) =>
      `Locked equipment spec:\n${specBlock(ctx.spec, ctx.sourceRefs, ctx.profile)}\n\nSite & operational inputs:\n${gapBlock("oq", ctx.gaps, ctx.profile)}${ursTraceBlock(ctx.upstream.urs)}\n\nThe IQ has been drafted (prerequisite satisfied). Draft the OQ test script now.`,
    build: (raw) => ({ kind: "protocol", ...validateProtocol("oq", raw) }),
    editability: (content) =>
      content.kind === "protocol" ? protocolEditabilityMap(content) : [],
  },
  pq: {
    template: "PQ_V1",
    schema: buildPqJsonSchema,
    system: (ctx) =>
      `You are a validation engineer drafting a Performance Qualification (PQ) protocol per GAMP 5, ASTM E2500-25 and EU GMP Annex 15. The PQ is an EXECUTABLE TEST SCRIPT verifying the equipment consistently makes acceptable product under production conditions. Prerequisite: OQ complete. Cover: ${(ctx.profile?.pq_items?.length ? ctx.profile.pq_items : PQ_TEST_ITEMS).join("; ")}. Acceptance criteria are tied to the product spec / USP — when those values are [GAP: …] inputs, keep the marker. Trace each case to the URS. Leave the execution columns blank.

${BASE_RULES}`,
    user: (ctx) =>
      `Locked equipment spec:\n${specBlock(ctx.spec, ctx.sourceRefs, ctx.profile)}\n\nSite & operational inputs (PQ recipe & acceptance criteria):\n${gapBlock("pq", ctx.gaps, ctx.profile)}${ursTraceBlock(ctx.upstream.urs)}\n\nThe OQ has been drafted (prerequisite satisfied). Draft the PQ test script now.`,
    build: (raw) => ({ kind: "protocol", ...validateProtocol("pq", raw) }),
    editability: (content) =>
      content.kind === "protocol" ? protocolEditabilityMap(content) : [],
  },
  vsr: {
    template: "VSR_V1",
    schema: buildVsrJsonSchema,
    system: () =>
      `You are a validation engineer drafting the Validation Summary Report (VSR) — the terminal document that closes the qualification — per GAMP 5 (2nd Ed), ASTM E2500-25 and EU GMP Annex 15. Summarise the URS/IQ/OQ/PQ activities, state deviations & resolutions, give an RTM coverage statement, list outstanding items, and make a release recommendation.

CRITICAL grounding rules: use ONLY the facts supplied below — never invent counts, coverage figures, or new outstanding items. Carry the supplied [GAP: …] / [NEEDS SME REVIEW] markers verbatim into outstanding_items. The protocols have not been executed yet (result columns blank), so the release recommendation MUST be CONDITIONAL — recommended for release subject to successful execution of the approved protocols and closure of the outstanding items — and explicitly conditional if any critical requirement is untraced.

${BASE_RULES}`,
    user: (ctx) =>
      `Equipment: ${ctx.spec.manufacturer ?? ""} ${ctx.spec.model ?? ""}.\n\nDerived facts (single source of truth — do not contradict or invent beyond these):\n${vsrFactsBlock(ctx)}\n\nDraft the Validation Summary Report now.`,
    build: (raw) => ({ kind: "vsr", ...validateVsr(raw) }),
    editability: (content) => (content.kind === "vsr" ? vsrEditabilityMap(content) : []),
  },
};

// ── Fixture fallback (golden rule #7) ───────────────────────────────────────────────

async function loadDocFixture(docId: DraftableDocId): Promise<GeneratedDocument | null> {
  try {
    const raw = await readFile(fixturePath(docId), "utf8");
    const parsed = JSON.parse(raw) as { content?: unknown };
    const content = DOC_CONFIG[docId].build(parsed.content ?? parsed);
    return {
      docId,
      content,
      fieldEditability: DOC_CONFIG[docId].editability(content),
      source: "fixture",
    };
  } catch {
    return null;
  }
}

// ── Live drafting ───────────────────────────────────────────────────────────────────

async function liveDraft(
  docId: DraftableDocId,
  ctx: DraftContext,
): Promise<GeneratedDocument | null> {
  const cfg = DOC_CONFIG[docId];

  // If a site reference template exists for this doc type, ground the draft on it by
  // appending it to the system prompt (guides section set + minimum coverage, not the JSON
  // shape). Missing template => "" => draft freely with the built-in role prompt only.
  const template = await loadDocTemplate(docId);
  const system = template
    ? `${cfg.system(ctx)}\n\n${templateBlock(template)}`
    : cfg.system(ctx);

  // Forced single-tool call against Nebius (OpenAI-compatible). Returns the parsed
  // JSON arguments directly; throws on timeout / missing tool call / bad JSON, which
  // generateDocumentDraft catches and falls back to the fixture.
  const emitted = await nebiusToolCall({
    model: NEBIUS_MODEL_DRAFT,
    system,
    user: cfg.user(ctx),
    toolName: "emit_document",
    parameters: cfg.schema() as Record<string, unknown>,
    timeoutMs: LIVE_BUDGET_MS,
  });

  const content = cfg.build(emitted);
  const doc: GeneratedDocument = {
    docId,
    content,
    fieldEditability: cfg.editability(content),
    source: "live",
  };
  return doc;
}

/** Lightweight provenance for the audit log (M7) — model + prompt size for the draft. */
export interface DraftMeta {
  model: string; // NEBIUS_MODEL_DRAFT when live; "fixture" when read from cache
  promptChars: number; // size of the rendered user prompt (input provenance)
}

export type DraftResult = GeneratedDocument & { meta: DraftMeta };

/**
 * Draft one document. Live attempt under a hard wall-clock budget; on no key / timeout /
 * error / empty-tool-call, fall back to the cached fixture so the demo always completes.
 * Returns the document plus lightweight meta the route records in the audit log.
 */
export async function generateDocumentDraft(
  docId: DraftableDocId,
  ctx: DraftContext,
): Promise<DraftResult> {
  const promptChars = DOC_CONFIG[docId].user(ctx).length;
  // The Sejong `sejong-*` fixtures are served ONLY for the seeded demo. For any other
  // equipment we never substitute tablet-press content — live generation only.
  const fixtureFallback = async (): Promise<DraftResult> => {
    if (ctx.allowFixture) {
      const fx = await loadDocFixture(docId);
      if (fx) return { ...fx, meta: { model: "fixture", promptChars } };
    }
    throw new Error(
      `generateDocumentDraft: live generation unavailable for "${docId}" and no fixture for this equipment.`,
    );
  };

  if (!hasNebiusEnv()) return fixtureFallback();

  try {
    const live = await liveDraft(docId, ctx);
    if (live) return { ...live, meta: { model: NEBIUS_MODEL_DRAFT, promptChars } };
  } catch {
    // timeout / network / parse error — fall through
  }

  return fixtureFallback();
}
