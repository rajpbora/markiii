import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Rulebook } from "./rulebook.types";

// The rulebook on disk is the single source of truth for WHICH documents exist
// and IN WHAT ORDER (golden rule #1). The LLM never decides the doc set.

let _cache: Rulebook | null = null;

const KNOWN_IDS: ReadonlySet<string> = new Set([
  "urs",
  "dq",
  "iq",
  "oq",
  "pq",
  "csv",
  "rtm",
  "vsr",
]);

/**
 * Shape validation: known ids, array depends_on, no self-deps, no dangling deps.
 * (Cycle-freeness is enforced separately when the DAG is built.) Throws on violation.
 */
export function assertValidRulebook(rb: unknown): asserts rb is Rulebook {
  const book = rb as Rulebook;
  if (!book || typeof book !== "object" || !Array.isArray(book.activities)) {
    throw new Error("rulebook: expected { activities: [...] }");
  }
  for (const activity of book.activities) {
    if (!activity.key || !Array.isArray(activity.documents)) {
      throw new Error("rulebook: every activity needs a key and a documents[]");
    }
    const ids = new Set(activity.documents.map((d) => d.id));
    for (const doc of activity.documents) {
      if (!KNOWN_IDS.has(doc.id)) {
        throw new Error(`rulebook: unknown document id "${doc.id}"`);
      }
      if (!Array.isArray(doc.depends_on)) {
        throw new Error(`rulebook: ${doc.id}.depends_on must be an array`);
      }
      for (const dep of doc.depends_on) {
        if (dep === doc.id) {
          throw new Error(`rulebook: ${doc.id} depends on itself`);
        }
        if (!ids.has(dep)) {
          throw new Error(`rulebook: ${doc.id} depends on missing doc "${dep}"`);
        }
      }
    }
  }
}

/** Default loader: reads + validates data/rulebook.json from cwd. Cached per process. */
export async function loadRulebook(): Promise<Rulebook> {
  if (_cache) return _cache;
  const path = join(process.cwd(), "data", "rulebook.json");
  const raw = await readFile(path, "utf8");
  const parsed: unknown = JSON.parse(raw);
  assertValidRulebook(parsed);
  _cache = parsed;
  return parsed;
}

/** Test seam: inject a literal rulebook (or reset with null) without disk I/O. */
export function __setRulebookForTest(rb: Rulebook | null): void {
  _cache = rb;
}
