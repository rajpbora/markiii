import { describe, it, expect } from "vitest";
import { validateUrs } from "../schemas/urs";
import { validateProtocol } from "../schemas/testScript";
import { ursEditabilityMap, protocolEditabilityMap } from "../schemas/fieldEditability";

// Pure-function tests for the M4 document validators + editability-map builders.
// No network/DB: they assert the normalization contract the drafter relies on —
// deterministic IDs, blanked execution columns, and the right field classes.

describe("validateUrs", () => {
  it("renumbers requirement IDs to URS-NNN regardless of model output", () => {
    const doc = validateUrs({
      title: "URS",
      requirements: [
        { id: "FOO", text: "a", category: "Functional", criticality: "Critical", source: "<source: brochure p.2>" },
        { id: "URS-99", text: "b", category: "Safety & EHS", criticality: "x", source: "[GAP: x]" },
      ],
    });
    expect(doc.requirements.map((r) => r.id)).toEqual(["URS-001", "URS-002"]);
    // unknown criticality coerces to Non-critical
    expect(doc.requirements[1].criticality).toBe("Non-critical");
  });

  it("coerces an unknown category to Functional", () => {
    const doc = validateUrs({
      requirements: [{ text: "a", category: "Nonsense", criticality: "Critical", source: "" }],
    });
    expect(doc.requirements[0].category).toBe("Functional");
  });
});

describe("validateProtocol", () => {
  const raw = {
    title: "OQ",
    test_cases: [
      {
        id: "x",
        test_step: "spin turret",
        method: "tachometer",
        acceptance_criteria: "within 2%",
        expected_result: "ok",
        // model tries to pre-fill execution columns — must be blanked
        actual_result: "PASS",
        pass_fail: "P",
        performed_by: "bot",
        date: "2026-01-01",
        source: "<source: brochure p.2>",
        urs_trace: ["URS-004"],
      },
    ],
  };

  it("renumbers test-case IDs and blanks the four execution columns", () => {
    const doc = validateProtocol("oq", raw);
    const tc = doc.test_cases[0];
    expect(tc.id).toBe("OQ-001");
    expect(tc.actual_result).toBe("");
    expect(tc.pass_fail).toBe("");
    expect(tc.performed_by).toBe("");
    expect(tc.date).toBe("");
    expect(tc.urs_trace).toEqual(["URS-004"]);
  });

  it("always attaches a deviation log and approval blocks", () => {
    const doc = validateProtocol("iq", { title: "IQ", test_cases: [] });
    expect(doc.deviation_log.length).toBeGreaterThan(0);
    expect(doc.pre_approval.length).toBeGreaterThan(0);
    expect(doc.post_approval.length).toBeGreaterThan(0);
    expect(doc.deviation_log[0].description).toBe("");
  });
});

describe("editability maps", () => {
  it("marks URS acceptance requirements editable and others system-generated", () => {
    const doc = validateUrs({
      requirements: [
        { text: "a", category: "Functional", criticality: "Critical", source: "" },
        { text: "b", category: "Acceptance", criticality: "Critical", source: "" },
      ],
    });
    const map = ursEditabilityMap(doc);
    const byPath = new Map(map.map((e) => [e.path, e.class]));
    expect(byPath.get("requirements[0].text")).toBe("system-generated");
    expect(byPath.get("requirements[1].text")).toBe("editable");
  });

  it("marks protocol execution columns editable, drafted columns system-generated, spec locked", () => {
    const doc = validateProtocol("oq", raw);
    const map = protocolEditabilityMap(doc);
    const byPath = new Map(map.map((e) => [e.path, e.class]));
    expect(byPath.get("test_cases[0].test_step")).toBe("system-generated");
    expect(byPath.get("test_cases[0].actual_result")).toBe("editable");
    expect(byPath.get("system_identification.model")).toBe("locked-from-spec");
    expect(byPath.get("pre_approval[0]")).toBe("signature");
  });

  const raw = {
    title: "OQ",
    test_cases: [
      {
        test_step: "spin",
        method: "m",
        acceptance_criteria: "a",
        expected_result: "e",
        source: "<source: brochure p.2>",
      },
    ],
  };
});
