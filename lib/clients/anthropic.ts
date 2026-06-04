import Anthropic from "@anthropic-ai/sdk";

// Server-only Anthropic client (golden rule #8: keys via env, never the browser).
// Constructed lazily so the app boots + typechecks even before ANTHROPIC_API_KEY
// is set; discovery degrades to the cached fixture when it's absent.

let _client: Anthropic | null = null;

/** Routing / extraction / compliance — the cheaper, faster model. */
export const MODEL_FAST = process.env.ANTHROPIC_MODEL_FAST ?? "claude-sonnet-4-6";
/** Document drafting (used from M4 on). */
export const MODEL_DRAFT = process.env.ANTHROPIC_MODEL_DRAFT ?? "claude-opus-4-8";

/** True when an API key is present — discoverer checks this before going live. */
export function hasAnthropicEnv(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/** Lazily-built singleton. Throws if the key is missing (callers guard on hasAnthropicEnv). */
export function getAnthropic(): Anthropic {
  if (_client) return _client;
  if (!hasAnthropicEnv()) {
    throw new Error(
      "Missing ANTHROPIC_API_KEY. Copy .env.local.example → .env.local and fill it in.",
    );
  }
  _client = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment
  return _client;
}
