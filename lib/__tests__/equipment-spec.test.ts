import { describe, it, expect, beforeEach } from "vitest";
import {
  validateEquipmentSpec,
  deriveFieldStatus,
  emptySpec,
} from "../schemas/equipmentSpec";
import { specLockGate, SpecNotLockedError, type SpecRow } from "../db/queries";

describe("validateEquipmentSpec", () => {
  it("whitelists keys, coerces numbers, and keeps only real source_refs", () => {
    const { spec, source_refs } = validateEquipmentSpec({
      manufacturer: "Sejong",
      stations: "18", // string -> number
      compression_main_kN: 80,
      junk_field: "ignore me", // not a spec key
      product_contact_material: null, // unknown
      source_refs: [
        { field: "stations", brochure_url: "http://x/p2", page: 2 },
        { field: "not_a_field", brochure_url: "http://x" }, // dropped
        { field: "manufacturer" }, // no url -> dropped
      ],
    });

    expect(spec.manufacturer).toBe("Sejong");
    expect(spec.stations).toBe(18);
    expect(spec.compression_main_kN).toBe(80);
    expect(spec.product_contact_material).toBeNull();
    expect("junk_field" in spec).toBe(false);
    expect(source_refs).toHaveLength(1);
    expect(source_refs[0].field).toBe("stations");
  });

  it("accepts the nested { spec } shape used by the fixture", () => {
    const { spec } = validateEquipmentSpec({ spec: { model: "GRC-18" } });
    expect(spec.model).toBe("GRC-18");
  });

  it("derives field status: unknown for nulls, extracted for cited values", () => {
    const payload = validateEquipmentSpec({
      manufacturer: "Sejong",
      stations: 18,
      source_refs: [{ field: "manufacturer", brochure_url: "http://x" }],
    });
    const status = deriveFieldStatus(payload);
    expect(status.manufacturer).toBe("extracted"); // has a source_ref
    expect(status.stations).toBe("edited"); // value but no citation
    expect(status.product_contact_material).toBe("unknown"); // null
  });

  it("emptySpec has every field null", () => {
    const spec = emptySpec();
    expect(Object.values(spec).every((v) => v === null)).toBe(true);
  });
});

describe("discoverer fallback ladder", () => {
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY; // no web_search
    delete process.env.NEBIUS_API_KEY; // no knowledge extraction → deterministic offline
  });

  it("serves the cached Sejong fixture ONLY when allowSejongFixture is set (demo)", async () => {
    const { discoverSpec } = await import("../agents/discoverer");
    const result = await discoverSpec({
      freeText: "Sejong rotary tablet press",
      allowSejongFixture: true,
    });
    expect(result.source).toBe("fixture");
    expect(result.spec.manufacturer).toMatch(/Sejong/);
    expect(result.spec.model).toBe("GRC-18");
    expect(result.source_refs.length).toBeGreaterThan(0);
    expect(result.spec.product_contact_material).toBeNull();
  });

  it("NEVER serves the Sejong fixture for other equipment — returns an empty scaffold", async () => {
    const { discoverSpec } = await import("../agents/discoverer");
    const result = await discoverSpec({
      label: "LyoBeta Mini",
      manufacturer: "Martin Christ",
      equipmentType: "lyophilizer",
      freeText: "we just received a LyoBeta Mini for our lab",
      allowSejongFixture: false,
    });
    expect(result.source).toBe("scaffold");
    expect(result.disambiguation).toBeNull();
    // No Sejong leakage: the GRC model must NOT appear.
    expect(result.spec.model).not.toBe("GRC-18");
    expect(result.spec.manufacturer).toBe("Martin Christ");
    expect(result.source_refs).toHaveLength(0);
  });
});

describe("specLockGate (the generation precondition)", () => {
  const base: Omit<SpecRow, "status"> = {
    spec: emptySpec(),
    source_refs: [],
    disambiguation: null,
    brochure_url: null,
    field_status: null,
    locked_by: null,
    locked_at: null,
  };

  it("throws on a missing spec", () => {
    expect(() => specLockGate(null, "run-1")).toThrow(SpecNotLockedError);
  });

  it("throws on a draft spec", () => {
    expect(() => specLockGate({ ...base, status: "draft" }, "run-1")).toThrow(
      SpecNotLockedError,
    );
  });

  it("passes once the spec is locked", () => {
    const locked: SpecRow = { ...base, status: "locked", locked_by: "A — VE" };
    expect(specLockGate(locked, "run-1").status).toBe("locked");
  });
});
