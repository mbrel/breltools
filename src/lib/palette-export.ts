import type { Palette } from "./color-generator";

export type ExportFormat = "css" | "tailwind" | "json";

function kebab(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, "$1-$2").replace(/\s+/g, "-").toLowerCase();
}

/** Flat ordered token map shared by every export format. */
export function paletteTokens(p: Palette) {
  const tokens: Record<string, string> = {
    primary: p.primary,
    "primary-hover": p.primaryHover,
    "primary-pressed": p.primaryPressed,
    "on-primary": p.textOnPrimary,
    secondary: p.secondary,
    "secondary-hover": p.secondaryHover,
    "secondary-pressed": p.secondaryPressed,
    "on-secondary": p.textOnSecondary,
    tertiary: p.tertiary,
    "tertiary-border": p.tertiaryBorder,
    link: p.link,
    "link-hover": p.linkHover,
    "banner-bg": p.bannerBg,
    "banner-border": p.bannerBorder,
    "banner-title": p.bannerTitle,
    "banner-body": p.bannerBody,
  };
  const neutral: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.neutralScale)) neutral[kebab(k)] = v;
  const accent: Record<string, string> = {};
  for (const s of p.accentScale) accent[String(s.step)] = s.hex;
  const tint: Record<string, string> = {};
  for (const s of p.tintScale) tint[String(s.step)] = s.hex;
  return { tokens, neutral, accent, tint };
}

export function exportPalette(p: Palette, format: ExportFormat): string {
  const { tokens, neutral, accent, tint } = paletteTokens(p);
  if (format === "json") {
    return JSON.stringify({ ...tokens, neutral, accent, tint }, null, 2);
  }
  if (format === "css") {
    const lines = [":root {", "  /* Tokens */"];
    for (const [k, v] of Object.entries(tokens)) lines.push(`  --color-${k}: ${v};`);
    lines.push("", "  /* Neutral */");
    for (const [k, v] of Object.entries(neutral)) lines.push(`  --neutral-${k}: ${v};`);
    lines.push("", "  /* Accent scale */");
    for (const [k, v] of Object.entries(accent)) lines.push(`  --accent-${k}: ${v};`);
    lines.push("", "  /* Tint scale */");
    for (const [k, v] of Object.entries(tint)) lines.push(`  --tint-${k}: ${v};`);
    lines.push("}");
    return lines.join("\n");
  }
  const obj = (o: Record<string, string>, indent: string) =>
    Object.entries(o).map(([k, v]) => `${indent}"${k}": "${v}",`).join("\n");
  return [
    "// tailwind.config.js",
    "module.exports = {",
    "  theme: {",
    "    extend: {",
    "      colors: {",
    obj(tokens, "        "),
    "        neutral: {",
    obj(neutral, "          "),
    "        },",
    "        accent: {",
    obj(accent, "          "),
    "        },",
    "        tint: {",
    obj(tint, "          "),
    "        },",
    "      },",
    "    },",
    "  },",
    "};",
  ].join("\n");
}
