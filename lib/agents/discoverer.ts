import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, hasAnthropicEnv, MODEL_FAST } from "../clients/anthropic";
import {
  EQUIPMENT_SPEC_JSON_SCHEMA,
  validateEquipmentSpec,
  type SpecPayload,
} from "../schemas/equipmentSpec";

// Brochure discovery + spec extraction (playbook §6, golden rules #6/#7).
//
// Live path: ask the FAST model to web-search the manufacturer datasheet (Sejong,
// US-distributed by Key International, which hosts public PDFs), read it, and call
// the `extract_spec` tool with structured specs + per-field source_refs. If the
// model/config is ambiguous it populates `disambiguation` instead of guessing.
//
// On success we WRITE THROUGH to the fixture so the demo can also run offline; on
// a missing key / network error we READ the fixture. Either way the caller gets
// the same validated SpecPayload shape.

const FIXTURE_PATH = join(process.cwd(), "data", "fixtures", "sejong-grc-spec.json");

export interface DiscoverInput {
  manufacturer?: string;
  model?: string; // a resolved model (e.g. after a disambiguation answer)
  freeText?: string; // the original intake text
}

export interface DiscoverResult extends SpecPayload {
  source: "live" | "fixture";
}

/** Read the cached resolved datasheet + extracted spec (offline fallback). */
export async function loadFixture(): Promise<SpecPayload> {
  const raw = await readFile(FIXTURE_PATH, "utf8");
  return validateEquipmentSpec(JSON.parse(raw));
}

/** Persist the resolved datasheet ref + spec so the demo can run offline next time. */
async function writeFixture(payload: SpecPayload): Promise<void> {
  await mkdir(join(process.cwd(), "data", "fixtures"), { recursive: true });
  const body = {
    resolved_datasheet: {
      manufacturer: payload.spec.manufacturer,
      distributor: payload.spec.distributor,
      model: payload.spec.model,
      series: payload.spec.series,
      brochure_url: payload.brochure_url,
    },
    spec: payload.spec,
    source_refs: payload.source_refs,
    disambiguation: payload.disambiguation,
  };
  await writeFile(FIXTURE_PATH, JSON.stringify(body, null, 2) + "\n", "utf8");
}

const SYSTEM = `You are a regulatory equipment-qualification assistant. Find the public manufacturer datasheet for the described equipment and extract its specifications.

Rules:
- Public data only. The Sejong rotary tablet press is distributed in the US by Key International, which hosts public PDF datasheets — prefer those.
- Use the web_search tool to locate and read the datasheet before extracting.
- Extract values ONLY from the datasheet. NEVER guess or fabricate a spec. Omit any field the datasheet does not state.
- Record a source_ref (field, brochure_url, page) for every field you fill.
- If the specific model/config is ambiguous (e.g. which GRC model, station count, or tooling type), DO NOT pick one — instead populate the "disambiguation" field with one targeted question and the candidate options.
- When you have searched and read the datasheet, call the extract_spec tool exactly once with your findings.`;

const EXTRACT_TOOL: Anthropic.Tool = {
  name: "extract_spec",
  description:
    "Return the extracted EquipmentSpec with per-field source_refs (or a disambiguation question if the model/config is ambiguous).",
  input_schema: EQUIPMENT_SPEC_JSON_SCHEMA as Anthropic.Tool.InputSchema,
};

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
// On timeout we abort the request and fall back to the cached fixture (golden rule #7).
const LIVE_BUDGET_MS = 55_000;

/** The live discovery loop, cancellable via AbortSignal. */
async function liveDiscover(
  input: DiscoverInput,
  signal: AbortSignal,
): Promise<DiscoverResult | null> {
  const client = getAnthropic();
  const ask =
    `Equipment intake: ${input.freeText ?? input.manufacturer ?? "Sejong rotary tablet press"}.` +
    (input.model
      ? `\nThe SME has confirmed the model is: ${input.model}. Extract that model's specs (no disambiguation needed). Limit web searches to what's needed, then call extract_spec.`
      : "");

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: ask }];
  const tools: Anthropic.ToolUnion[] = [WEB_SEARCH_TOOL, EXTRACT_TOOL];

  // Bounded loop: one free round to search + read, then FORCE the extract_spec
  // tool so a chatty model can't spin the live demo.
  for (let i = 0; i < 4; i++) {
    const forceExtract = i >= 1; // after one search round, make it emit the tool
    const res = await client.messages.create(
      {
        model: MODEL_FAST,
        max_tokens: 4096,
        system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
        tools,
        tool_choice: forceExtract ? { type: "tool", name: "extract_spec" } : { type: "auto" },
        messages,
      },
      { signal },
    );

    const extracted = findExtractInput(res.content);
    if (extracted) {
      const payload = validateEquipmentSpec(extracted);
      // Cache the resolved datasheet only when we actually got specs (not a bare
      // disambiguation), so the offline fixture stays a complete spec.
      if (!payload.disambiguation) {
        await writeFixture(payload).catch(() => {});
      }
      return { ...payload, source: "live" };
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
 * Discover + extract live, with a fixture fallback. The live attempt runs under a
 * hard wall-clock budget; on timeout / error / no-key it returns the cached fixture
 * so the demo always completes the gate.
 */
export async function discoverSpec(input: DiscoverInput): Promise<DiscoverResult> {
  if (!hasAnthropicEnv()) {
    return { ...(await loadFixture()), source: "fixture" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LIVE_BUDGET_MS);
  try {
    const result = await liveDiscover(input, controller.signal);
    if (result) return result;
  } catch {
    // aborted / network / parse error — fall through to the fixture
  } finally {
    clearTimeout(timer);
  }
  return { ...(await loadFixture()), source: "fixture" };
}
