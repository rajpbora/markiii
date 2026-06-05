import { describe, it, expect } from "vitest";
import { isSejongEquipment } from "../agents/sejongDemo";

describe("isSejongEquipment (gates the committed fixtures to the demo)", () => {
  it("matches the seeded Sejong tablet press by label or type", () => {
    expect(isSejongEquipment("Sejong GRC-18", null)).toBe(true);
    expect(isSejongEquipment("we received a GRC-18", null)).toBe(true);
    expect(isSejongEquipment(null, "rotary tablet press")).toBe(true);
    expect(isSejongEquipment("GRC 33", null)).toBe(true);
  });

  it("does NOT match other equipment (so fixtures never leak)", () => {
    expect(isSejongEquipment("LyoBeta Mini", "lyophilizer")).toBe(false);
    expect(isSejongEquipment("GEA autoclave", "autoclave")).toBe(false);
    expect(isSejongEquipment(null, null)).toBe(false);
    expect(isSejongEquipment(undefined, undefined)).toBe(false);
  });
});
