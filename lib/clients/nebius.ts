import OpenAI from "openai";

// Server-only Nebius client (golden rule #8: keys via env, never the browser).
// Nebius AI Studio is OpenAI-compatible, so we drive it with the `openai` SDK
// pointed at the Nebius base URL. This replaces Anthropic for drafting,
// extraction, compliance review, and equipment-profile generation. Anthropic is
// kept ONLY for the web_search tool in discovery (lib/clients/anthropic.ts).
//
// Constructed lazily so the app boots + typechecks before NEBIUS_API_KEY is set;
// every LLM agent guards on hasNebiusEnv() and degrades to a cached fixture.

const NEBIUS_BASE_URL = "https://api.studio.nebius.com/v1/";

let _client: OpenAI | null = null;

/** High-quality tier — document drafting + equipment-profile generation. */
export const NEBIUS_MODEL_DRAFT =
  process.env.NEBIUS_MODEL_DRAFT ?? "Qwen/Qwen3-235B-A22B-Instruct-2507";
/** Fast tier — spec extraction + compliance review. */
export const NEBIUS_MODEL_FAST =
  process.env.NEBIUS_MODEL_FAST ?? "Qwen/Qwen3-30B-A3B-Instruct-2507";

/** True when a Nebius key is present — agents check this before going live. */
export function hasNebiusEnv(): boolean {
  return Boolean(process.env.NEBIUS_API_KEY);
}

/** Lazily-built singleton. Throws if the key is missing (callers guard on hasNebiusEnv). */
export function getNebius(): OpenAI {
  if (_client) return _client;
  if (!hasNebiusEnv()) {
    throw new Error(
      "Missing NEBIUS_API_KEY. Copy .env.local.example → .env.local and fill it in.",
    );
  }
  _client = new OpenAI({
    baseURL: NEBIUS_BASE_URL,
    apiKey: process.env.NEBIUS_API_KEY,
  });
  return _client;
}

export interface NebiusToolCallOptions {
  model: string;
  system: string;
  user: string;
  /** Tool/function name the model is forced to call. */
  toolName: string;
  /** JSON Schema for the tool's parameters (reuse our existing schema builders). */
  parameters: Record<string, unknown>;
  /** Wall-clock budget in ms; the call aborts and the caller falls back to fixture. */
  timeoutMs?: number;
  temperature?: number;
  maxTokens?: number;
}

/**
 * Forced single-tool call against Nebius (OpenAI tool-calling). Mirrors the
 * Anthropic "forced tool" pattern the agents relied on: the model MUST call
 * `toolName`, and we return its parsed JSON arguments. Throws on timeout, a
 * missing tool call, or unparseable arguments — callers catch and use the
 * cached fixture so the demo stays offline-reliable.
 */
export async function nebiusToolCall(
  opts: NebiusToolCallOptions,
): Promise<Record<string, unknown>> {
  const client = getNebius();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 90_000);
  try {
    const res = await client.chat.completions.create(
      {
        model: opts.model,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 8192,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: opts.toolName,
              parameters: opts.parameters as Record<string, unknown>,
            },
          },
        ],
        tool_choice: {
          type: "function",
          function: { name: opts.toolName },
        },
      },
      { signal: controller.signal },
    );

    const message = res.choices[0]?.message;
    const call = message?.tool_calls?.[0];
    if (!call || call.function.name !== opts.toolName) {
      throw new Error(`nebiusToolCall: model did not call "${opts.toolName}"`);
    }
    const args = call.function.arguments;
    try {
      return JSON.parse(args) as Record<string, unknown>;
    } catch {
      throw new Error("nebiusToolCall: tool arguments were not valid JSON");
    }
  } finally {
    clearTimeout(timeout);
  }
}
