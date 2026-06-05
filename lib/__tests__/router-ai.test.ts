import { describe, it, expect } from "vitest";
import rawRulebook from "../../data/rulebook.json";
import type { Rulebook } from "../agents/rulebook.types";
import { routeActivityWith, looksLikeEquipmentIntake } from "../agents/router";
import {
  comingSoonDocs,
  rulebookDeferredAsRequired,
  CORE_SIX_CODES,
} from "../agents/requirementsPlanner";

const rb = rawRulebook as unknown as Rulebook;
const activity = rb.activities[0];

describe("router — extended RoutingResult shape", () => {
  it("deterministic match carries matchMethod + empty extras", () => {
    const r = routeActivityWith(
      "we just received a Sejong rotary tablet press for our lab",
      rb.activities,
    );
    expect(r.matched).toBe(true);
    expect(r.matchMethod).toBe("deterministic");
    expect(r.extractedEquipment).toBeNull();
    expect(r.additionalRequired).toEqual([]); // filled in by the route handler, not here
  });

  it("noMatch has matchMethod 'none' and empty extras", () => {
    const r = routeActivityWith("i would like to bake a cake", rb.activities);
    expect(r.matched).toBe(false);
    expect(r.matchMethod).toBe("none");
    expect(r.additionalRequired).toEqual([]);
  });
});

describe("looksLikeEquipmentIntake (offline generic-fallback gate)", () => {
  it("accepts unknown equipment phrased as intake", () => {
    expect(
      looksLikeEquipmentIntake("we just received a LyoBeta Mini for our lab"),
    ).toBe(true);
    expect(looksLikeEquipmentIntake("installing a new GEA autoclave")).toBe(true);
  });

  it("rejects clearly off-domain text", () => {
    expect(looksLikeEquipmentIntake("what's the weather today?")).toBe(false);
    expect(looksLikeEquipmentIntake("write me a poem about the sea")).toBe(false);
  });
});

describe("requirementsPlanner helpers", () => {
  it("rulebookDeferredAsRequired maps DQ/CSV to coming-soon RequiredDocs", () => {
    const docs = rulebookDeferredAsRequired(activity);
    expect(docs.map((d) => d.code).sort()).toEqual(["csv", "dq"]);
    expect(docs.every((d) => d.draftable === false)).toBe(true);
  });

  it("comingSoonDocs drops the Core-6 we actually draft", () => {
    const full = [
      { code: "urs", name: "URS", draftable: true, rationale: "" },
      { code: "iq", name: "IQ", draftable: true, rationale: "" },
      { code: "csv", name: "CSV", draftable: false, rationale: "computerized" },
      { code: "cal", name: "Calibration", draftable: false, rationale: "critical" },
    ];
    const extras = comingSoonDocs(full);
    expect(extras.map((d) => d.code).sort()).toEqual(["cal", "csv"]);
    for (const code of CORE_SIX_CODES) {
      expect(extras.some((d) => d.code === code)).toBe(false);
    }
  });
});
