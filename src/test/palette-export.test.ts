import { describe, it, expect } from "vitest";
import { generatePalette } from "@/lib/color-generator";
import { exportPalette } from "@/lib/palette-export";

const p = generatePalette("Calm", "Blue");

describe("palette export", () => {
  it("CSS contains primary and every accent step", () => {
    const css = exportPalette(p, "css");
    expect(css).toContain(`--color-primary: ${p.primary};`);
    for (const s of p.accentScale) expect(css).toContain(`--accent-${s.step}: ${s.hex};`);
  });
  it("JSON parses and round-trips primary", () => {
    const j = JSON.parse(exportPalette(p, "json"));
    expect(j.primary).toBe(p.primary);
    expect(j.neutral.paper).toBe(p.neutralScale.paper);
  });
  it("Tailwind includes accent block", () => {
    expect(exportPalette(p, "tailwind")).toContain(`"${p.accentScale[0].step}": "${p.accentScale[0].hex}"`);
  });
});
