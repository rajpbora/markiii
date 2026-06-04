import { describe, it, expect } from "vitest";
import { deriveRtm } from "../agents/rtm";
import { rtmEditabilityMap, vsrEditabilityMap } from "../schemas/fieldEditability";
import type { UrsDocument } from "../schemas/urs";
import { validateProtocol } from "../schemas/testScript";
import { validateVsr } from "../schemas/vsr";

// Pure-function tests for the M5 RTM derivation (golden rule #4: derived, never authored)
// and the VSR validator. No network/DB.

const urs: UrsDocument = {
  title: "User Requirement Specification — Test Press",
  purpose: "p",
  system_description: "d",
  requirements: [
    { id: "URS-001", text: "Critical, traced", category: "Functional", criticality: "Critical", source: "<source: brochure p.2>" },
    { id: "URS-002", text: "Critical, untraced", category: "Performance", criticality: "Critical", source: "[GAP: ac_tablet_weight]" },
    { id: "URS-003", text: "Non-critical, traced", category: "Utilities & Environment", criticality: "Non-critical", source: "<source: brochure p.4>" },
  ],
};

// IQ traces URS-001; OQ traces URS-001; PQ traces URS-003. URS-002 has no coverage.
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
  test_cases: [{ test_step: "perform", method: "m", acceptance_criteria: "a", expected_result: "e", source: "s", urs_trace: ["URS-003"] }],
});

describe("deriveRtm", () => {
  const doc = deriveRtm(urs, iq, oq, pq);
  const rtm = doc.content;
  if (rtm.kind !== "rtm") throw new Error("expected rtm");

  it("links each test case into the right phase column by urs_trace", () => {
    const row1 = rtm.rows.find((r) => r.urs_id === "URS-001")!;
    expect(row1.iq_refs).toEqual(["IQ-001"]);
    expect(row1.oq_refs).toEqual(["OQ-001"]);
    expect(row1.pq_refs).toEqual([]);
    expect(row1.status).toBe("Traced");

    const row3 = rtm.rows.find((r) => r.urs_id === "URS-003")!;
    expect(row3.pq_refs).toEqual(["PQ-001"]);
    expect(row3.status).toBe("Traced");
  });

  it("carries the URS source as the spec ref and reserves DQ/CSV columns", () => {
    const row1 = rtm.rows.find((r) => r.urs_id === "URS-001")!;
    expect(row1.spec_ref).toBe("<source: brochure p.2>");
    expect(row1.dq_ref).toMatch(/DQ deferred/);
    expect(row1.csv_ref).toMatch(/CSV deferred/);
  });

  it("flags an untraced critical requirement and renumbers RTM-NNN", () => {
    expect(rtm.rows.map((r) => r.id)).toEqual(["RTM-001", "RTM-002", "RTM-003"]);
    const row2 = rtm.rows.find((r) => r.urs_id === "URS-002")!;
    expect(row2.status).toBe("Not traced");
  });

  it("computes coverage with criticals listed first in untraced", () => {
    expect(rtm.coverage.critical_total).toBe(2);
    expect(rtm.coverage.critical_traced).toBe(1);
    expect(rtm.coverage.all_critical_traced).toBe(false);
    expect(rtm.coverage.untraced).toEqual(["URS-002"]);
  });

  it("derives a read-only (system-generated) editability map", () => {
    const map = rtmEditabilityMap(rtm);
    expect(map.length).toBeGreaterThan(0);
    expect(map.every((e) => e.class === "system-generated")).toBe(true);
  });
});

describe("validateVsr", () => {
  it("coerces fields and always attaches the approval block", () => {
    const doc = validateVsr({
      title: "VSR",
      scope: "s",
      activity_summary: "a",
      rtm_coverage_statement: "all critical traced",
      release_recommendation: "conditional",
      outstanding_items: ["[GAP: serial number]", "URS-016 untraced"],
    });
    expect(doc.approval.length).toBe(2);
    expect(doc.approval.map((a) => a.role)).toContain("QA Approval");
    expect(doc.approval[0].signature).toBe("");
    // a default deviations line is supplied when the model omits it
    expect(doc.deviations).not.toBe("");
    expect(doc.outstanding_items).toEqual(["[GAP: serial number]", "URS-016 untraced"]);
  });

  it("tags narrative system-generated and approval as signature", () => {
    const doc = validateVsr({ scope: "s" });
    const map = vsrEditabilityMap(doc);
    const byPath = new Map(map.map((e) => [e.path, e.class]));
    expect(byPath.get("rtm_coverage_statement")).toBe("system-generated");
    expect(byPath.get("release_recommendation")).toBe("system-generated");
    expect(byPath.get("approval[0]")).toBe("signature");
  });
});
