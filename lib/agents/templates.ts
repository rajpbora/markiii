import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DraftableDocId } from "./drafter";

// Per-document reference authoring guides (site templates) under data/templates/. When a
// template exists for a document type, it is injected into the drafter's system prompt as
// the authoritative reference for that document's section set, minimum body checklist and
// writing conventions (see loadDocTemplate / templateBlock).
//
// docId -> filename. RTM is DERIVED in code (lib/agents/rtm.ts), never drafted by the LLM,
// so it has no entry here even though 05_RTM_...md exists. CSV/SOP/DQ are not generated in
// the MVP. A docId absent from this map (or a missing file) => no template, draft freely.
const TEMPLATE_FILES: Partial<Record<DraftableDocId, string>> = {
  urs: "01_URS_User_Requirements_Specification.md",
  iq: "02_IQ_Installation_Qualification.md",
  oq: "03_OQ_Operational_Qualification.md",
  pq: "04_PQ_Performance_Qualification.md",
  vsr: "08_VSR_Validation_Summary_Report.md",
};

// Resolved template text, cached per docId for the process. "" means "no template" — the
// caller treats that as "draft freely" (no prompt injection).
const cache = new Map<DraftableDocId, string>();

/**
 * Load the reference template for a document type, or "" if none exists in the repo.
 * Read failures (missing file, etc.) degrade gracefully to "" so drafting never breaks.
 */
export async function loadDocTemplate(docId: DraftableDocId): Promise<string> {
  const cached = cache.get(docId);
  if (cached !== undefined) return cached;

  const file = TEMPLATE_FILES[docId];
  let text = "";
  if (file) {
    try {
      text = (await readFile(join(process.cwd(), "data", "templates", file), "utf8")).trim();
    } catch {
      text = ""; // no template in repo for this doc — fine, draft freely
    }
  }
  cache.set(docId, text);
  return text;
}

/** Frame a template as a system-prompt reference block: guides CONTENT, not the JSON shape. */
export function templateBlock(template: string): string {
  return `Reference template (site authoring guide for this document type). Treat it as the authoritative reference for the document's section set, the body items/checks to cover at minimum, and the writing conventions. Cover every applicable item from the template's body checklist; where the template calls for content you have no grounded spec/gap input for, emit the item with a [GAP: …] / [NEEDS SME REVIEW] marker rather than inventing a value. Still emit your answer ONLY through the emit_document tool in the required structure — the template guides CONTENT, not the JSON shape.

--- BEGIN TEMPLATE ---
${template}
--- END TEMPLATE ---`;
}
