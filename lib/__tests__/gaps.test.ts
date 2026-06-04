import { describe, it, expect } from "vitest";
import {
  GAP_FIELDS,
  validateGapInputs,
  prefillFromSpec,
} from "../schemas/gaps";
import {
  EQUIPMENT_SPEC_FIELDS,
  emptySpec,
  type SpecFieldKey,
  type SpecFieldStatusMap,
} from "../schemas/equipmentSpec";

const VALID_DOC_IDS = new Set(["urs", "dq", "iq", "oq", "pq", "csv", "rtm", "vsr"]);
const SPEC_KEYS = new Set<string>(EQUIPMENT_SPEC_FIELDS.map((f) => f.key));

describe("validateGapInputs", () => {
  it("whitelists known gap keys, coerces values to string, drops empties", () => {
    const { answers, na } = validateGapInputs({
      answers: {
        site_electrical_supply: "400 V, 3-phase",
        pq_num_batches: 3, // number -> string
        not_a_gap: "ignore me", // not in catalog
        ac_hardness: "", // empty -> dropped
      },
      na: {
        surface_finish_Ra: true,
        env_humidity: false, // falsey -> dropped
        bogus: true, // unknown key -> dropped
      },
    });

    expect(answers.site_electrical_supply).toBe("400 V, 3-phase");
    expect(answers.pq_num_batches).toBe("3");
    expect("not_a_gap" in answers).toBe(false);
    expect("ac_hardness" in answers).toBe(false);
    expect(na.surface_finish_Ra).toBe(true);
    expect("env_humidity" in na).toBe(false);
    expect("bogus" in na).toBe(false);
  });

  it("tolerates non-object input", () => {
    expect(validateGapInputs(null)).toEqual({ answers: {}, na: {} });
    expect(validateGapInputs("nope")).toEqual({ answers: {}, na: {} });
  });
});

describe("prefillFromSpec", () => {
  it("seeds only known, non-unknown spec fields and flags them prefilled", () => {
    const spec = emptySpec();
    spec.electrical_supply = "400 V, 3-phase, 50 Hz";
    spec.compressed_air = "6 bar";
    spec.product_contact_material = null; // a real gap

    const fieldStatus = {} as SpecFieldStatusMap;
    for (const f of EQUIPMENT_SPEC_FIELDS) fieldStatus[f.key] = "extracted";
    fieldStatus.compressed_air = "unknown"; // marked unknown at the gate -> not prefilled

    const { answers, prefilled } = prefillFromSpec(spec, fieldStatus);

    expect(answers.site_electrical_supply).toBe("400 V, 3-phase, 50 Hz");
    expect(prefilled.has("site_electrical_supply")).toBe(true);
    // unknown-marked + null fields stay true gaps
    expect("site_compressed_air" in answers).toBe(false);
    expect("product_contact_material" in answers).toBe(false);
  });

  it("returns empty when nothing is known", () => {
    const { answers, prefilled } = prefillFromSpec(emptySpec(), null);
    expect(Object.keys(answers)).toHaveLength(0);
    expect(prefilled.size).toBe(0);
  });
});

describe("GAP_FIELDS catalog integrity", () => {
  it("every prefillFromSpec references a real EquipmentSpec key", () => {
    for (const f of GAP_FIELDS) {
      if (f.prefillFromSpec) {
        expect(SPEC_KEYS.has(f.prefillFromSpec as SpecFieldKey)).toBe(true);
      }
    }
  });

  it("every consumedBy entry is a valid DocId and every key is unique", () => {
    const seen = new Set<string>();
    for (const f of GAP_FIELDS) {
      expect(f.consumedBy.length).toBeGreaterThan(0);
      for (const d of f.consumedBy) expect(VALID_DOC_IDS.has(d)).toBe(true);
      expect(seen.has(f.key)).toBe(false);
      seen.add(f.key);
    }
  });

  it("select fields declare options", () => {
    for (const f of GAP_FIELDS) {
      if (f.kind === "select") expect((f.options ?? []).length).toBeGreaterThan(0);
    }
  });
});
