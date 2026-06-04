import { describe, it, expect } from "vitest";
import { validateComplianceReview } from "../schemas/compliance";
import { extractEmittedIds, deriveTraceabilityLinks } from "../agents/persistArtifacts";
import { buildDocx } from "../export/docx";
import { deriveRtm } from "../agents/rtm";
import { validateProtocol } from "../schemas/testScript";
import { validateVsr } from "../schemas/vsr";
import type { UrsDocument } from "../schemas/urs";
import type { DocumentRow } from "../db/queries";

// Pure-function tests for M7 (compliance validator, artifact extraction, docx builder).
// No network/DB.

// ── shared fixtures ────────────────────────────────────────────────────────────────
const urs: UrsDocument = {
  title: "User Requirement Specification — Test Press",
  purpose: "Purpose narrative.",
  system_description: "System description.",
  requirements: [
    { id: "URS-001", text: "Traced critical", category: "Functional", criticality: "Critical", source: "<source: brochure p.2>" },
    { id: "URS-002", text: "Untraced critical [GAP: weight]", category: "Acceptance", criticality: "Critical", source: "[GAP: ac_tablet_weight]" },
  ],
};
const iq = validateProtocol("iq", {
  title: "IQ",
  test_cases: [{ test_step: "install", method: "m", acceptance_criteria: "a", expected_result: "e", source: "s", urs_trace: ["URS-001"] }],
});
const oq = validateProtocol("oq", {
  title: "OQ",
  test_cases: [{ test_step: "operate", method: "m", acceptance_criteria: "a", expected_result: "e", source: "s", urs_trace: ["URS-001"] }],
});
const pq = validateProtocol("pq", {
  title: "PQ",
  test_cases: [{ test_step: "perform", method: "m", acceptance_criteria: "a", expected_result: "e", source: "[GAP: recipe]", urs_trace: ["URS-001"] }],
});
const rtm = deriveRtm(urs, iq, oq, pq).content;
if (rtm.kind !== "rtm") throw new Error("expected rtm");

// ── validateComplianceReview ─────────────────────────────────────────────────────────
describe("validateComplianceReview", () => {
  it("coerces unknown status to needs_sme_review and recomputes the summary", () => {
    const review = validateComplianceReview("urs", {
      required_items: [
        { section: "Structure", requirement: "Purpose present", status: "present", detail: "ok", reference: "GAMP 5" },
        { section: "Structure", requirement: "Acceptance present", status: "totally-bogus", detail: "x", reference: "Annex 15" },
        { section: "Traceability", requirement: "Critical traced", status: "missing", detail: "URS-002 untraced", reference: "ASTM E2500-25" },
        { section: "x", requirement: "", status: "present", detail: "dropped — no text", reference: "" },
      ],
      regulatory_notes: "Flag 21 CFR Part 11 for the deferred CSV branch.",
    });
    // the empty-requirement item is dropped
    expect(review.required_items).toHaveLength(3);
    // bogus status downgraded
    expect(review.required_items[1].status).toBe("needs_sme_review");
    // summary recomputed from items (never trusted from the model)
    expect(review.summary).toEqual({ present: 1, missing: 1, needs_sme_review: 1 });
    expect(review.docId).toBe("urs");
  });
});

// ── extractEmittedIds ────────────────────────────────────────────────────────────────
describe("extractEmittedIds", () => {
  it("pulls URS / protocol / RTM ids with the right kind", () => {
    expect(extractEmittedIds({ kind: "urs", ...urs })).toEqual([
      { emittedId: "URS-001", kind: "requirement" },
      { emittedId: "URS-002", kind: "requirement" },
    ]);
    expect(extractEmittedIds({ kind: "protocol", ...iq })).toEqual([
      { emittedId: "IQ-001", kind: "test_case" },
    ]);
    const rtmIds = extractEmittedIds(rtm);
    expect(rtmIds[0]).toEqual({ emittedId: "RTM-001", kind: "rtm_row" });
    // VSR emits no traced ids
    expect(extractEmittedIds({ kind: "vsr", ...validateVsr({ title: "VSR" }) })).toEqual([]);
  });
});

// ── deriveTraceabilityLinks ──────────────────────────────────────────────────────────
describe("deriveTraceabilityLinks", () => {
  it("explodes each RTM row's phase refs into one link per test id, carrying status", () => {
    const links = deriveTraceabilityLinks(rtm);
    // URS-001 is verified by IQ-001 (iq) and OQ-001 (oq) and PQ-001 (pq)
    expect(links).toEqual(
      expect.arrayContaining([
        { ursId: "URS-001", phase: "iq", testId: "IQ-001", status: "Traced" },
        { ursId: "URS-001", phase: "oq", testId: "OQ-001", status: "Traced" },
        { ursId: "URS-001", phase: "pq", testId: "PQ-001", status: "Traced" },
      ]),
    );
    // URS-002 is untraced → produces no links
    expect(links.some((l) => l.ursId === "URS-002")).toBe(false);
  });
});

// ── buildDocx ────────────────────────────────────────────────────────────────────────
function row(content: DocumentRow["content"]): DocumentRow {
  return {
    docId: content.kind === "protocol" ? "iq" : (content.kind as DocumentRow["docId"]),
    template: null,
    content,
    fieldEditability: [],
    source: "fixture",
    generatedBy: "agent",
    generatedAt: null,
  };
}

describe("buildDocx", () => {
  it("returns a non-empty Buffer for each document kind", async () => {
    for (const content of [
      { kind: "urs", ...urs } as const,
      { kind: "protocol", ...iq } as const,
      rtm,
      { kind: "vsr", ...validateVsr({ title: "VSR", outstanding_items: ["[GAP: recipe]"] }) } as const,
    ]) {
      const buf = await buildDocx(row(content), "Sejong GRC-S");
      expect(buf.length).toBeGreaterThan(0);
      // .docx files are zip archives — they start with the PK signature.
      expect(buf.subarray(0, 2).toString("latin1")).toBe("PK");
    }
  });

  it("preserves a [GAP: …] marker verbatim in the output bytes", async () => {
    // the PQ test case carries a [GAP: recipe] source; it must survive into the docx xml.
    const buf = await buildDocx(row({ kind: "protocol", ...pq }), "Sejong");
    // the docx is zipped, so inflate via jszip to inspect the document xml
    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(buf);
    const xml = await zip.file("word/document.xml")!.async("string");
    expect(xml).toContain("[GAP: recipe]");
  });
});
