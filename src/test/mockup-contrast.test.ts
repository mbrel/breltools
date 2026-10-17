import { describe, expect, it } from "vitest";
import { generatePalette } from "@/lib/color-generator";
import { mockupContrastPairs } from "@/components/WebsitePreview";

describe("mockup contrast (AA badge)", () => {
  it("passes for the light custom colours that used to break the footer", () => {
    for (const hex of ["#FFE1E1", "#FFF8C4", "#3366FF"]) {
      const p = generatePalette("None", "Custom", hex);
      expect(mockupContrastPairs(p).every((r) => r.passes)).toBe(true);
    }
  });

  it("fails when the mockup would paint unreadable text", () => {
    const p = generatePalette("None", "Custom", "#FFE1E1");
    const broken = { ...p, neutralScale: { ...p.neutralScale, textMuted: p.neutralScale.paper } };
    const fails = mockupContrastPairs(broken).filter((r) => !r.passes).map((r) => r.label);
    expect(fails).toContain("Hero text");
  });
});
