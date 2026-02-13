// ─── Color Generator Logic ───
// Deterministic HSL-based palette with COTY 2026 refinement layer

export type Mood = "Calm" | "Bold" | "Playful" | "Serious";
export type ColorDirection =
  | "Blue" | "Teal" | "Green" | "Lime" | "Yellow"
  | "Orange" | "Red" | "Pink" | "Purple" | "Neutral";

export interface PaletteColor {
  label: string;
  hex: string;
}

export interface Palette {
  primary: string;
  primaryHover: string;
  primaryPressed: string;
  secondary: string;
  secondaryHover: string;
  tertiary: string;
  link: string;
  linkHover: string;
  bannerBg: string;
  bannerBorder: string;
  textOnPrimary: string;
  textOnSecondary: string;
  textOnBanner: string;
  textPrimary: string;
  textSecondary: string;
}

// ─── Constants ───

const HUE_MAP: Record<ColorDirection, number> = {
  Blue: 220, Teal: 190, Green: 140, Lime: 95, Yellow: 55,
  Orange: 30, Red: 5, Pink: 330, Purple: 270, Neutral: 0,
};

interface MoodBaseline {
  s: number;
  l: number;
  hoverDelta: number;
  pressedDelta: number;
}

const MOOD_BASELINES: Record<Mood, MoodBaseline> = {
  Calm:    { s: 45, l: 50, hoverDelta: -4, pressedDelta: -8 },
  Bold:    { s: 88, l: 42, hoverDelta: -8, pressedDelta: -14 },
  Playful: { s: 85, l: 60, hoverDelta: -8, pressedDelta: -12 },
  Serious: { s: 30, l: 38, hoverDelta: -4, pressedDelta: -8 },
};

export const MOOD_RADIUS: Record<Mood, number> = {
  Serious: 8,
  Calm: 12,
  Bold: 14,
  Playful: 16,
};

// ─── Helpers ───

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sN = s / 100;
  const lN = l / 100;
  const c = (1 - Math.abs(2 * lN - 1)) * sN;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lN - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60)       { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else              { r = c; g = 0; b = x; }
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase();
}

function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function relativeLuminance(r: number, g: number, b: number): number {
  const srgb = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hex1: string, hex2: string): number {
  const parse = (hex: string) => {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)] as [number, number, number];
  };
  const l1 = relativeLuminance(...parse(hex1));
  const l2 = relativeLuminance(...parse(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function bestTextColor(bgHex: string): string {
  const white = "#FFFFFF";
  const dark = "#111111";
  const cw = contrastRatio(bgHex, white);
  const cd = contrastRatio(bgHex, dark);

  // Both pass AA
  if (cw >= 4.5 && cd >= 4.5) {
    // Parse bg luminance to decide preference
    const h = bgHex.replace("#", "");
    const rgb = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)] as [number, number, number];
    const lum = relativeLuminance(...rgb);
    // For darker/saturated backgrounds prefer white, for light prefer dark
    return lum < 0.4 ? white : dark;
  }

  return cd >= cw ? dark : white;
}

// ─── Main Generator ───

export function generatePalette(mood: Mood, direction: ColorDirection): Palette {
  const isNeutral = direction === "Neutral";
  const H = HUE_MAP[direction];
  const baseline = MOOD_BASELINES[mood];

  let S = isNeutral ? 8 : baseline.s;
  let L = baseline.l;
  let hoverDelta = baseline.hoverDelta;
  let pressedDelta = baseline.pressedDelta;

  // ─── COTY 2026 Conditional Refinement Layer ───

  if (!isNeutral) {
    if (mood === "Calm") S = S * 0.92;
    else if (mood === "Serious") S = S * 0.95;
    else if (mood === "Playful") S = clamp(S * 1.05, 30, 85);
    // Bold: no saturation reduction
    S = clamp(S, 30, 85);
  } else {
    S = clamp(S, 5, 12);
  }

  L = clamp(L, 38, 60);

  // State differentiation by mood
  if (mood === "Calm" || mood === "Serious") {
    hoverDelta = clamp(hoverDelta, -6, -4);
    pressedDelta = clamp(pressedDelta, -10, -8);
  } else {
    // Bold / Playful: stronger shifts
    hoverDelta = clamp(hoverDelta, -12, -8);
    pressedDelta = clamp(pressedDelta, -14, -12);
  }

  // ─── Derived Colors ───

  const primaryHex = hslToHex(H, S, L);
  const primaryHoverHex = hslToHex(H, S, L + hoverDelta);
  const primaryPressedHex = hslToHex(H, S, L + pressedDelta);

  const secondaryS = S * 0.65;
  const secondaryL = L + 18;
  const secondaryHex = hslToHex(H, secondaryS, secondaryL);
  const secondaryHoverHex = hslToHex(H, secondaryS, secondaryL - 4);

  // ─── Tertiary & Banner (mood-aware) ───

  let tertiaryS: number, tertiaryL: number;
  let bannerBgS: number, bannerBgL: number;
  let bannerBorderS: number, bannerBorderL: number;

  if (mood === "Bold") {
    tertiaryS = S * 0.40;
    tertiaryL = clamp(L + 29, 65, 90);
    bannerBgS = S * 0.32;
    bannerBgL = clamp(L + 33, 72, 92);
    bannerBorderS = S * 0.38;
    bannerBorderL = clamp(L + 21, 58, 80);
  } else if (mood === "Playful") {
    tertiaryS = S * 0.45;
    tertiaryL = clamp(L + 27, 65, 90);
    bannerBgS = S * 0.35;
    bannerBgL = clamp(L + 31, 72, 92);
    bannerBorderS = S * 0.38;
    bannerBorderL = clamp(L + 21, 58, 80);
  } else {
    // Calm / Serious: soft cloud bias
    tertiaryS = S * 0.32;
    tertiaryL = clamp(L + 37, 75, 95);
    bannerBgS = S * 0.25;
    bannerBgL = clamp(L + 41, 80, 96);
    bannerBorderS = S * 0.34;
    bannerBorderL = clamp(L + 21, 60, 82);
  }

  let tertiaryHex = hslToHex(H, tertiaryS, tertiaryL);

  const linkS = S * 0.90;
  let linkL = L - 5;
  let linkHex = hslToHex(H, linkS, linkL);
  let linkHoverL = linkL - 6;
  let linkHoverHex = hslToHex(H, linkS, linkHoverL);

  let bannerBgHex = hslToHex(H, bannerBgS, bannerBgL);

  const bannerBorderHex = hslToHex(H, bannerBorderS, bannerBorderL);

  // ─── Hue-tinted text tokens ───

  let textPrimaryHex: string;
  let textSecondaryHex: string;

  if (isNeutral) {
    textPrimaryHex = "#111111";
    textSecondaryHex = hslToHex(0, 0, 35);
  } else {
    textPrimaryHex = hslToHex(H, 10, 16);
    textSecondaryHex = hslToHex(H, 8, 35);
  }

  // ─── Text-on-white safety ───

  const ensureContrastOnWhite = (hex: string, h: number, s: number, l: number): [string, number] => {
    let adj = l;
    while (contrastRatio(hslToHex(h, s, adj), "#FFFFFF") < 4.5 && adj > 10) {
      adj -= 2;
    }
    return [hslToHex(h, s, adj), adj];
  };

  // Link
  if (contrastRatio(linkHex, "#FFFFFF") < 4.5) {
    [linkHex, linkL] = ensureContrastOnWhite(linkHex, H, linkS, linkL);
    linkHoverHex = hslToHex(H, linkS, linkL - 6);
  }
  // Link hover
  if (contrastRatio(linkHoverHex, "#FFFFFF") < 4.5) {
    [linkHoverHex] = ensureContrastOnWhite(linkHoverHex, H, linkS, linkL - 6);
  }
  // Tertiary text (primary color used on white bg) — darken if needed
  let tertiaryTextHex = primaryHex;
  if (contrastRatio(tertiaryTextHex, "#FFFFFF") < 4.5) {
    let ttL = L;
    while (contrastRatio(hslToHex(H, S, ttL), "#FFFFFF") < 4.5 && ttL > 10) {
      ttL -= 2;
    }
    tertiaryTextHex = hslToHex(H, S, ttL);
  }
  // Text Primary
  if (!isNeutral && contrastRatio(textPrimaryHex, "#FFFFFF") < 4.5) {
    [textPrimaryHex] = ensureContrastOnWhite(textPrimaryHex, H, 10, 16);
  }
  // Text Secondary
  if (contrastRatio(textSecondaryHex, "#FFFFFF") < 4.5) {
    const tsh = isNeutral ? 0 : H;
    const tss = isNeutral ? 0 : 8;
    [textSecondaryHex] = ensureContrastOnWhite(textSecondaryHex, tsh, tss, 35);
  }

  // ─── Accessibility (text on colored surfaces) ───

  let textOnPrimary = bestTextColor(primaryHex);
  let adjustedL = L;
  let cr = contrastRatio(primaryHex, textOnPrimary);
  while (cr < 4.5 && adjustedL >= 38 && adjustedL <= 60) {
    adjustedL += textOnPrimary === "#111111" ? 1 : -1;
    const adjusted = hslToHex(H, S, adjustedL);
    textOnPrimary = bestTextColor(adjusted);
    cr = contrastRatio(adjusted, textOnPrimary);
  }

  // Text on secondary
  const textOnSecondary = bestTextColor(secondaryHex);

  let textOnBanner = bestTextColor(bannerBgHex);
  let bannerBgLAdj = bannerBgL;
  let crBanner = contrastRatio(bannerBgHex, textOnBanner);
  while (crBanner < 4.5 && bannerBgLAdj >= 70 && bannerBgLAdj <= 96) {
    bannerBgLAdj += textOnBanner === "#111111" ? 1 : -1;
    bannerBgHex = hslToHex(H, bannerBgS, bannerBgLAdj);
    textOnBanner = bestTextColor(bannerBgHex);
    crBanner = contrastRatio(bannerBgHex, textOnBanner);
  }

  // tertiaryTextHex used for contrast validation; not exposed separately

  return {
    primary: primaryHex,
    primaryHover: primaryHoverHex,
    primaryPressed: primaryPressedHex,
    secondary: secondaryHex,
    secondaryHover: secondaryHoverHex,
    tertiary: tertiaryHex,
    link: linkHex,
    linkHover: linkHoverHex,
    bannerBg: bannerBgHex,
    bannerBorder: bannerBorderHex,
    textOnPrimary,
    textOnSecondary,
    textOnBanner,
    textPrimary: textPrimaryHex,
    textSecondary: textSecondaryHex,
  };
}

export function getPaletteColors(palette: Palette): PaletteColor[] {
  return [
    { label: "Primary Button", hex: palette.primary },
    { label: "Primary Button Hover", hex: palette.primaryHover },
    { label: "Primary Button Pressed", hex: palette.primaryPressed },
    { label: "Secondary Button", hex: palette.secondary },
    { label: "Secondary Button Hover", hex: palette.secondaryHover },
    { label: "Tertiary Button", hex: palette.tertiary },
    { label: "Link", hex: palette.link },
    { label: "Link Hover", hex: palette.linkHover },
    { label: "Banner Background", hex: palette.bannerBg },
    { label: "Banner Border", hex: palette.bannerBorder },
    { label: "Text Primary", hex: palette.textPrimary },
    { label: "Text Secondary", hex: palette.textSecondary },
    { label: "Text on Primary", hex: palette.textOnPrimary },
    { label: "Text on Secondary", hex: palette.textOnSecondary },
    { label: "Text on Banner", hex: palette.textOnBanner },
  ];
}

/** Check ALL preview text/bg pairs pass AA 4.5:1 */
export function checkAllContrast(palette: Palette): boolean {
  const CARD_BG = "#FFFFFF";
  const checks = [
    // Button text on button bg
    [palette.textOnPrimary, palette.primary],
    [palette.textOnSecondary, palette.secondary],
    // Link & tertiary button text on card white
    [palette.link, CARD_BG],
    [palette.primary, CARD_BG], // tertiary button uses primary as text color
    // Banner text on banner bg
    [palette.textPrimary, palette.bannerBg],
    [palette.textSecondary, palette.bannerBg],
    [palette.textOnBanner, palette.bannerBg],
    // Banner CTA (primary button inside banner)
    [palette.textOnPrimary, palette.primary],
  ];
  return checks.every(([fg, bg]) => contrastRatio(fg, bg) >= 4.5);
}

export function checkPrimaryContrast(palette: Palette): boolean {
  return contrastRatio(palette.primary, palette.textOnPrimary) >= 4.5;
}

export function checkBannerContrast(palette: Palette): boolean {
  return contrastRatio(palette.bannerBg, palette.textOnBanner) >= 4.5;
}

export const MOODS: Mood[] = ["Calm", "Bold", "Playful", "Serious"];

export const COLOR_DIRECTIONS: ColorDirection[] = [
  "Blue", "Teal", "Green", "Lime", "Yellow",
  "Orange", "Red", "Pink", "Purple", "Neutral",
];

export const DIRECTION_SWATCHES: Record<ColorDirection, string> = {
  Blue: hslToHex(220, 55, 52),
  Teal: hslToHex(190, 55, 48),
  Green: hslToHex(140, 50, 45),
  Lime: hslToHex(95, 50, 48),
  Yellow: hslToHex(55, 65, 50),
  Orange: hslToHex(30, 70, 50),
  Red: hslToHex(5, 60, 48),
  Pink: hslToHex(330, 55, 52),
  Purple: hslToHex(270, 55, 50),
  Neutral: hslToHex(0, 5, 50),
};
