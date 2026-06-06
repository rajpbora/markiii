import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, hasAnthropicEnv, MODEL_FAST } from "../clients/anthropic";
import { hasNebiusEnv, NEBIUS_MODEL_FAST, nebiusToolCall } from "../clients/nebius";
import {
  buildSpecJsonSchema,
  deriveFieldStatus,
  emptySpec,
  EQUIPMENT_SPEC_FIELDS,
  validateEquipmentSpec,
  type SpecFieldMeta,
  type SpecPayload,
} from "../schemas/equipmentSpec";

// Brochure discovery + spec extraction (playbook §6, golden rules #6/#7), now fully
// equipment-DYNAMIC. The caller passes the run's equipment context (label, manufacturer,
// model, class) AND the per-equipment profile's spec_fields, so the search is targeted
// and the extracted fields are the RIGHT fields for THIS equipment — not a tablet press.
//
// Fallback ladder (no Sejong placeholder is EVER served for other equipment):
//   1. uploaded brochure text → Nebius extract (no web_search)
//   2. Anthropic web_search → targeted live discovery
//   3. (Sejong demo only) the committed sejong-grc-spec fixture
//   4. Nebius "from knowledge" extraction (no web_search) for the named equipment
//   5. an honest empty editable scaffold built from the profile's spec_fields
// We never write fixtures at runtime (that cross-contaminated the Sejong seed).

const FIXTURE_PATH = join(process.cwd(), "data", "fixtures", "sejong-grc-spec.json");

export interface DiscoverInput {
  manufacturer?: string;
  model?: string; // a resolved/known model (exact model → targeted search, no disambiguation)
  equipmentType?: string; // normalized class, e.g. "lyophilizer"
  label?: string; // human equipment label, e.g. "LyoBeta Mini"
  freeText?: string; // the original intake text
  /** The per-equipment spec field set (from the QualificationProfile). Drives the
   *  extract schema, validation, and the empty scaffold. Defaults to the tablet-press set. */
  specFields?: SpecFieldMeta[];
  /** True only for the seeded Sejong demo — gates the committed offline fixture. */
  allowSejongFixture?: boolean;
  /**
   * Text of an uploaded brochure/manual (PDF or Markdown, already parsed). When
   * present we extract the spec from THIS text via Nebius — no Anthropic, no
   * web_search — instead of searching the web.
   */
  uploadedText?: string;
}

export interface DiscoverResult extends SpecPayload {
  source: "live" | "knowledge" | "scaffold" | "fixture";
}

/** Read the cached resolved datasheet + extracted spec (Sejong demo offline fallback). */
export async function loadFixture(): Promise<SpecPayload> {
  const raw = await readFile(FIXTURE_PATH, "utf8");
  return validateEquipmentSpec(JSON.parse(raw));
}

// Shared across every extraction path: the #1 failure mode is a datasheet whose spec
// table lists several model variants as COLUMNS, from which the model grabs values
// inconsistently (one field from the 15S column, another from the 22S column). This rule
// forces single-column consistency and routes genuine ambiguity to the disambiguation gate.
const MULTI_VARIANT_RULE = `CRITICAL — model variants: datasheets often present SEVERAL models as COLUMNS in ONE spec table (e.g. "GRC-15S | GRC-18S | GRC-22S"). NEVER mix values across columns — every field you emit MUST come from the SAME single model column.
- If a target model is given and matches one column header, take every value from THAT column only; do NOT ask a disambiguation question.
- If NO model is given, OR the given value is a SERIES/family name shared by multiple columns (e.g. it ends in "series" or is a prefix of several headers), treat it as ambiguous: populate "disambiguation" with the question "This datasheet lists several models — which one did you receive?" and options = the EXACT column headers (e.g. ["GRC-15S","GRC-18S","GRC-22S"]).
- If you still proceed without asking, you MUST pick the SINGLE most-capable (highest-capacity) column and take EVERY value from that ONE column — never a blend.
- Set the spec "model" field to the exact column you used, and note that column in each source_ref's page (e.g. "p.5 · GRC-18S column") for provenance.`;

const LIVE_SYSTEM = `You are a regulatory equipment-qualification assistant. Find the public manufacturer datasheet for the described equipment and extract its specifications.

Rules:
- Public data only. Prefer the manufacturer's own datasheet / brochure PDF (or an authorized distributor's).
- Use the web_search tool to locate and read the datasheet before extracting.
- Extract values ONLY from the datasheet. NEVER guess or fabricate a spec. Omit any field the datasheet does not state.
- Record a source_ref (field, brochure_url, page) for every field you fill.
- If the specific model/config is ambiguous (e.g. which variant, capacity, or configuration), DO NOT pick one — instead populate the "disambiguation" field with one targeted question and the candidate options.
- When you have searched and read the datasheet, call the extract_spec tool exactly once with your findings.

${MULTI_VARIANT_RULE}`;

// Extraction from an UPLOADED datasheet (no web search): the model reads only the
// supplied text and fills the same EquipmentSpec schema, citing page/section.
const UPLOAD_SYSTEM = `You are a regulatory equipment-qualification assistant. Extract the equipment specifications ONLY from the provided datasheet/manual text below.

Rules:
- Use ONLY the supplied text. Do NOT search the web or use outside knowledge.
- Extract values ONLY when the text states them. NEVER guess or fabricate a spec. Omit any field the text does not state.
- For every field you fill, record a source_ref citing the page or section it came from (use the document name/URL if present, otherwise "uploaded brochure").
- If the specific model/config is ambiguous from the text, populate "disambiguation" with one targeted question and the candidate options instead of guessing.
- Call the extract_spec tool exactly once with your findings.

${MULTI_VARIANT_RULE}`;

// Extraction from the model's GENERAL KNOWLEDGE (no web search, no datasheet). Used when
// web_search isn't available. Honest about provenance: no source_refs, flagged for SME.
const KNOWLEDGE_SYSTEM = `You are a regulatory equipment-qualification assistant. Using your general knowledge of the NAMED equipment, fill the specification schema with values that are standard/typical for that specific equipment.

Rules:
- Fill ONLY values you are reasonably confident are correct for this specific model/family. OMIT anything uncertain — never fabricate.
- Do NOT populate source_refs — these values are knowledge-based (not read from a datasheet) and will be flagged for SME verification.
- If the exact model/configuration is genuinely ambiguous AND not already specified by the user, populate "disambiguation" with ONE targeted question and the candidate options. Otherwise extract directly without asking.
- Call the extract_spec tool exactly once.

${MULTI_VARIANT_RULE}`;

// Keep the uploaded text within the FAST model's context window.
const UPLOAD_TEXT_LIMIT = 40_000;

function fieldsOf(input: DiscoverInput): SpecFieldMeta[] {
  return input.specFields && input.specFields.length ? input.specFields : EQUIPMENT_SPEC_FIELDS;
}

/** A one-line description of the equipment for targeted search / extraction prompts. */
function equipmentDescriptor(input: DiscoverInput): string {
  const parts = [input.manufacturer, input.model ?? input.label, input.equipmentType].filter(
    (s): s is string => Boolean(s && s.trim()),
  );
  if (parts.length) return parts.join(" ");
  return input.freeText ?? input.label ?? "the described equipment";
}

/** Does this payload carry any actual extracted data (a value or a disambiguation)? */
function hasData(payload: SpecPayload): boolean {
  if (payload.disambiguation) return true;
  return Object.values(payload.spec).some((v) => v != null && v !== "");
}

/** Extract the spec from already-parsed uploaded brochure text via Nebius (no web_search).
 *  When `model` is supplied (extracted at intake or pinned by a disambiguation answer), the
 *  prompt targets that one model COLUMN so a multi-variant table can't be blended. */
async function extractFromUploadedText(
  uploadedText: string,
  fields: SpecFieldMeta[],
  model?: string,
): Promise<DiscoverResult | null> {
  const text = uploadedText.slice(0, UPLOAD_TEXT_LIMIT);
  const targetModel = model?.trim();
  const modelHint = targetModel
    ? `The SME indicated the model is "${targetModel}". If it matches one column header, extract THAT column's values directly (no disambiguation). If it is a series/family name spanning several variant columns, disambiguate among those exact columns instead of guessing.\n\n`
    : "";
  const args = await nebiusToolCall({
    model: NEBIUS_MODEL_FAST,
    system: UPLOAD_SYSTEM,
    user: `${modelHint}Datasheet / manual text:\n\n${text}`,
    toolName: "extract_spec",
    parameters: buildSpecJsonSchema(fields) as Record<string, unknown>,
    timeoutMs: LIVE_BUDGET_MS,
  });
  const payload = validateEquipmentSpec(args, fields);
  const field_status = deriveFieldStatus(payload, fields);
  return { ...payload, field_status, source: "live" };
}

/** Extract the spec from the model's knowledge of the named equipment via Nebius (no web_search). */
async function extractFromKnowledge(
  input: DiscoverInput,
  fields: SpecFieldMeta[],
): Promise<DiscoverResult | null> {
  const user =
    `Equipment: ${input.label ?? input.freeText ?? equipmentDescriptor(input)}\n` +
    (input.manufacturer ? `Manufacturer: ${input.manufacturer}\n` : "") +
    (input.model ? `Model: ${input.model}\n` : "") +
    (input.equipmentType ? `Equipment class: ${input.equipmentType}\n` : "") +
    (input.model
      ? `\nThe model is confirmed — extract its specs directly; do NOT ask a disambiguation question.`
      : `\nIf the exact model is ambiguous, ask one targeted disambiguation question instead of guessing.`) +
    `\n\nExtract the specification now via extract_spec.`;
  const args = await nebiusToolCall({
    model: NEBIUS_MODEL_FAST,
    system: KNOWLEDGE_SYSTEM,
    user,
    toolName: "extract_spec",
    parameters: buildSpecJsonSchema(fields) as Record<string, unknown>,
    timeoutMs: LIVE_BUDGET_MS,
  });
  const payload = validateEquipmentSpec(args, fields);
  // Knowledge-based values are not from a datasheet — drop any source_refs the model invented.
  const cleaned: SpecPayload = { ...payload, source_refs: [], brochure_url: null };
  if (!hasData(cleaned)) return null; // no useful data → caller falls to the empty scaffold
  const field_status = deriveFieldStatus(cleaned, fields);
  return { ...cleaned, field_status, source: "knowledge" };
}

/** Honest empty editable scaffold from the profile fields (identity prefilled). Never Sejong. */
function emptyScaffold(input: DiscoverInput, fields: SpecFieldMeta[]): DiscoverResult {
  const spec = emptySpec(fields);
  if ("manufacturer" in spec && input.manufacturer) spec.manufacturer = input.manufacturer;
  if ("model" in spec && (input.model || input.label)) spec.model = input.model ?? input.label ?? null;
  const payload: SpecPayload = { spec, source_refs: [], disambiguation: null, brochure_url: null };
  return { ...payload, field_status: deriveFieldStatus(payload, fields), source: "scaffold" };
}

function buildExtractTool(fields: SpecFieldMeta[]): Anthropic.Tool {
  return {
    name: "extract_spec",
    description:
      "Return the extracted EquipmentSpec with per-field source_refs (or a disambiguation question if the model/config is ambiguous).",
    input_schema: buildSpecJsonSchema(fields) as Anthropic.Tool.InputSchema,
  };
}

// web_search_20260209 (dynamic filtering) — supported on Sonnet 4.6.
const WEB_SEARCH_TOOL = { type: "web_search_20260209", name: "web_search" } as const;

function findExtractInput(content: Anthropic.ContentBlock[]): unknown | null {
  for (const block of content) {
    if (block.type === "tool_use" && block.name === "extract_spec") {
      return block.input;
    }
  }
  return null;
}

// Wall-clock budget for the whole live attempt. A single web_search call can run
// the server-side search loop for minutes; without a hard ceiling the demo hangs.
const LIVE_BUDGET_MS = 55_000;

/** The live (web_search) discovery loop, cancellable via AbortSignal. */
async function liveDiscover(
  input: DiscoverInput,
  fields: SpecFieldMeta[],
  signal: AbortSignal,
): Promise<DiscoverResult | null> {
  const client = getAnthropic();
  const descriptor = equipmentDescriptor(input);
  const ask =
    `Equipment intake: ${input.freeText ?? descriptor}.\n` +
    `Search the web for: "${descriptor} datasheet specifications". ` +
    (input.model
      ? `The SME has confirmed the model is "${input.model}" — extract that model's specs (no disambiguation needed). `
      : "") +
    `Limit web searches to what's needed, then call extract_spec.`;

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: ask }];
  const tools: Anthropic.ToolUnion[] = [WEB_SEARCH_TOOL, buildExtractTool(fields)];

  // Bounded loop: one free round to search + read, then FORCE the extract_spec tool.
  for (let i = 0; i < 4; i++) {
    const forceExtract = i >= 1;
    const res = await client.messages.create(
      {
        model: MODEL_FAST,
        max_tokens: 4096,
        system: [{ type: "text", text: LIVE_SYSTEM, cache_control: { type: "ephemeral" } }],
        tools,
        tool_choice: forceExtract ? { type: "tool", name: "extract_spec" } : { type: "auto" },
        messages,
      },
      { signal },
    );

    const extracted = findExtractInput(res.content);
    if (extracted) {
      const payload = validateEquipmentSpec(extracted, fields);
      const field_status = deriveFieldStatus(payload, fields);
      return { ...payload, field_status, source: "live" };
    }

    messages.push({ role: "assistant", content: res.content });
    if (res.stop_reason === "pause_turn") continue;
    if (res.stop_reason === "end_turn") {
      messages.push({
        role: "user",
        content: "Now call the extract_spec tool with what you found in the datasheet.",
      });
    }
  }
  return null; // no usable extract within the loop
}

/**
 * Discover + extract, fully equipment-dynamic. Tries (in order) uploaded text →
 * web_search → the Sejong fixture (demo only) → Nebius-from-knowledge → an empty
 * scaffold. NEVER serves the Sejong fixture for non-Sejong equipment.
 */
export async function discoverSpec(input: DiscoverInput): Promise<DiscoverResult> {
  const fields = fieldsOf(input);

  // 1. Uploaded-brochure path: extract from THAT text via Nebius — no web_search.
  const uploaded = input.uploadedText?.trim();
  if (uploaded && hasNebiusEnv()) {
    try {
      const result = await extractFromUploadedText(uploaded, fields, input.model);
      if (result && hasData(result)) return result;
    } catch {
      // fall through to the other paths
    }
  }

  // 2. Live web_search discovery (targeted) when an Anthropic key is present.
  if (hasAnthropicEnv()) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), LIVE_BUDGET_MS);
    try {
      const result = await liveDiscover(input, fields, controller.signal);
      if (result && hasData(result)) return result;
    } catch {
      // aborted / network / parse error — fall through
    } finally {
      clearTimeout(timer);
    }
  }

  // 3. Sejong demo only: the curated offline fixture (preserves its GRC disambiguation).
  if (input.allowSejongFixture) {
    return { ...(await loadFixture()), source: "fixture" };
  }

  // 4. Nebius from-knowledge extraction (no web_search) for the named equipment.
  if (hasNebiusEnv()) {
    try {
      const result = await extractFromKnowledge(input, fields);
      if (result) return result;
    } catch {
      // fall through to the scaffold
    }
  }

  // 5. Honest empty editable scaffold — never a Sejong placeholder.
  return emptyScaffold(input, fields);
}
