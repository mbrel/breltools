// ─── OKLCH-Based Color Generation Engine ───
// Perceptually uniform color space with scale-based token mapping

export type Mood = "Calm" | "Bold" | "Playful" | "Serious";
export type ColorDirection =
  | "Blue" | "Teal" | "Green" | "Lime" | "Yellow"
  | "Orange" | "Red" | "Pink" | "Purple" | "Neutral";

export interface PaletteColor {
  label: string;
  hex: string;
  group?: string;
}

export interface ScaleStep {
  step: number;
  hex: string;
}

export interface NeutralScale {
  paper: string;
  surface: string;
  textStrong: string;
  textMuted: string;
  onDark: string;
  onLight: string;
}

export interface Palette {
  // Scales
  accentScale: ScaleStep[];
  tintScale: ScaleStep[];
  neutralScale: NeutralScale;
  // Final tokens
  primary: string;
  primaryHover: string;
  primaryPressed: string;
  secondary: string;
  secondaryHover: string;
  secondaryPressed: string;
  tertiary: string;
  tertiaryBorder: string;
  tertiaryHoverBg: string;
  tertiaryActiveBg: string;
  link: string;
  linkHover: string;
  bannerBg: string;
  bannerBorder: string;
  bannerTitle: string;
  bannerBody: string;
  textOnPrimary: string;
  textOnSecondary: string;
  textOnPrimaryHover: string;
  textOnPrimaryPressed: string;
  textOnSecondaryHover: string;
  textOnSecondaryPressed: string;
}

// ─── Constants ───

const HUE_MAP: Record<ColorDirection, number> = {
  Blue: 250, Teal: 195, Green: 155, Lime: 130, Yellow: 95,
  Orange: 60, Red: 25, Pink: 350, Purple: 300, Neutral: 0,
};

export const MOOD_RADIUS: Record<Mood, number> = {
  Serious: 8,
  Calm: 12,
  Bold: 14,
  Playful: 16,
};

const ACCENT_CHROMA_MULT: Record<Mood, number> = {
  Serious: 0.8,
  Calm: 0.9,
  Bold: 1.0,
  Playful: 1.1,
};

const SURFACE_CHROMA_CAP: Record<Mood, number> = {
  Serious: 0.012,
  Calm: 0.018,
  Bold: 0.022,
  Playful: 0.022,
};

// Accent scale parameters (OKLCH L and base C)
const ACCENT_L = [0.97, 0.93, 0.87, 0.78, 0.68, 0.58, 0.48, 0.40, 0.33, 0.27];
const ACCENT_C = [0.01, 0.03, 0.06, 0.10, 0.14, 0.16, 0.15, 0.13, 0.10, 0.08];
const ACCENT_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

// Tint scale parameters
const TINT_L = [0.97, 0.95, 0.92, 0.88];
const TINT_C = [0.008, 0.012, 0.018, 0.025];
const TINT_STEPS = [50, 100, 200, 300];

// ─── OKLCH → HEX Conversion ───

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function oklchToOklab(L: number, C: number, h: number): [number, number, number] {
  const hRad = (h * Math.PI) / 180;
  return [L, C * Math.cos(hRad), C * Math.sin(hRad)];
}

function oklabToLinearRgb(L: number, a: number, b: number): [number, number, number] {
  // OKLab to LMS (approximate)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  // LMS to linear sRGB
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  return [r, g, bl];
}

function linearToSrgb(c: number): number {
  if (c <= 0.0031308) return 12.92 * c;
  return 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function oklchToHex(L: number, C: number, h: number): string {
  const [okL, okA, okB] = oklchToOklab(L, C, h);
  const [lr, lg, lb] = oklabToLinearRgb(okL, okA, okB);

  const r = Math.round(clamp(linearToSrgb(lr), 0, 1) * 255);
  const g = Math.round(clamp(linearToSrgb(lg), 0, 1) * 255);
  const b = Math.round(clamp(linearToSrgb(lb), 0, 1) * 255);

  const hex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase();
}

// ─── HEX → Luminance (for WCAG contrast) ───

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function relativeLuminance(r: number, g: number, b: number): number {
  const srgb = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(...parseHex(hex1));
  const l2 = relativeLuminance(...parseHex(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ─── Scale Generators ───

function generateAccentScale(hue: number, chromaMultiplier: number): ScaleStep[] {
  return ACCENT_STEPS.map((step, i) => ({
    step,
    hex: oklchToHex(ACCENT_L[i], ACCENT_C[i] * chromaMultiplier, hue),
  }));
}

function generateTintScale(hue: number, chromaCap: number): ScaleStep[] {
  return TINT_STEPS.map((step, i) => ({
    step,
    hex: oklchToHex(TINT_L[i], Math.min(TINT_C[i], chromaCap), hue),
  }));
}

function generateNeutralScale(hue: number): NeutralScale {
  const isNeutral = hue === 0;
  const nc = isNeutral ? 0.003 : 0.008;
  return {
    paper: oklchToHex(0.965, nc, hue),
    surface: oklchToHex(0.985, nc * 0.5, hue),
    textStrong: oklchToHex(0.20, isNeutral ? 0 : 0.012, hue),
    textMuted: oklchToHex(0.40, isNeutral ? 0 : 0.010, hue),
    onDark: oklchToHex(0.96, nc * 0.6, hue),
    onLight: oklchToHex(0.18, isNeutral ? 0 : 0.015, hue),
  };
}

// ─── Contrast Helpers ───

function pickForeground(bg: string, onDark: string, onLight: string): string {
  const crDark = contrastRatio(onDark, bg);
  const crLight = contrastRatio(onLight, bg);

  if (crDark >= 4.5 && crLight >= 4.5) return onDark; // prefer light text on dark bg
  if (crDark >= 4.5) return onDark;
  if (crLight >= 4.5) return onLight;

  // Neither passes — return whichever is better
  return crDark >= crLight ? onDark : onLight;
}

function findPassingStep(
  scale: ScaleStep[],
  bgHex: string,
  startIdx: number,
  direction: "darker" | "lighter",
): ScaleStep | null {
  const step = direction === "darker" ? 1 : -1;
  for (let i = startIdx; i >= 0 && i < scale.length; i += step) {
    if (contrastRatio(scale[i].hex, bgHex) >= 4.5) return scale[i];
  }
  return null;
}

// ─── Main Generator ───

export function generatePalette(mood: Mood, direction: ColorDirection): Palette {
  const hue = HUE_MAP[direction];
  const chromaMult = ACCENT_CHROMA_MULT[mood];
  const surfaceCap = SURFACE_CHROMA_CAP[mood];

  const accentScale = generateAccentScale(hue, chromaMult);
  const tintScale = generateTintScale(hue, surfaceCap);
  const neutralScale = generateNeutralScale(hue);

  const { onDark, onLight, paper, textStrong, textMuted } = neutralScale;

  // Helper to get accent step by index
  const accent = (idx: number) => accentScale[idx].hex;

  // ─── Primary Button: accent-700 (index 7) ───
  let primaryIdx = 7;
  let primaryBg = accent(primaryIdx);
  let textOnPrimary = pickForeground(primaryBg, onDark, onLight);

  // If neither passes, shift bg
  if (contrastRatio(textOnPrimary, primaryBg) < 4.5) {
    // Try darker
    for (let i = primaryIdx + 1; i < accentScale.length; i++) {
      const bg = accent(i);
      const fg = pickForeground(bg, onDark, onLight);
      if (contrastRatio(fg, bg) >= 4.5) {
        primaryIdx = i;
        primaryBg = bg;
        textOnPrimary = fg;
        break;
      }
    }
  }

  const hoverIdx = Math.min(primaryIdx + 1, accentScale.length - 1);
  const pressedIdx = Math.min(primaryIdx + 2, accentScale.length - 1);
  const primaryHover = accent(hoverIdx);
  const primaryPressed = accent(pressedIdx);
  const textOnPrimaryHover = pickForeground(primaryHover, onDark, onLight);
  const textOnPrimaryPressed = pickForeground(primaryPressed, onDark, onLight);

  // ─── Secondary Button: accentTint-200 (index 2) ───
  const secondaryBg = tintScale[2].hex;
  const textOnSecondary = pickForeground(secondaryBg, onDark, onLight);
  const secondaryHover = tintScale[3].hex;
  // Pressed: use a slightly darker tint than hover — generate one between tint-300 and accent-50
  const secondaryPressed = tintScale[3].hex; // same as hover for now
  const textOnSecondaryHover = pickForeground(secondaryHover, onDark, onLight);
  const textOnSecondaryPressed = pickForeground(secondaryPressed, onDark, onLight);

  // ─── Link: darkest accent step passing 4.5:1 vs paper, starting at 700 ───
  let linkStep = findPassingStep(accentScale, paper, 7, "darker");
  if (!linkStep) linkStep = accentScale[accentScale.length - 1]; // fallback to 900
  const linkHex = linkStep.hex;

  // Link hover: one step darker
  const linkHoverIdx = Math.min(
    accentScale.findIndex((s) => s.step === linkStep!.step) + 1,
    accentScale.length - 1
  );
  const linkHoverHex = accentScale[linkHoverIdx].hex;

  // ─── Tertiary: transparent bg, border = accent-300, text = linkText ───
  const tertiaryBorder = accentScale[3].hex; // accent-300
  const tertiaryHoverBg = tintScale[1].hex;  // accentTint-100
  const tertiaryActiveBg = tintScale[2].hex; // accentTint-200

  // Validate tertiary text vs backgrounds, darken if needed
  let tertiaryText = linkHex;
  if (contrastRatio(tertiaryText, paper) < 4.5) {
    const passing = findPassingStep(accentScale, paper, 7, "darker");
    if (passing) tertiaryText = passing.hex;
  }
  if (contrastRatio(tertiaryText, tertiaryHoverBg) < 4.5) {
    const passing = findPassingStep(accentScale, tertiaryHoverBg, 8, "darker");
    if (passing) tertiaryText = passing.hex;
  }

  // ─── Banner ───
  const bannerBg = tintScale[0].hex;     // accentTint-50
  const bannerBorder = tintScale[2].hex; // accentTint-200
  const bannerTitle = textStrong;
  const bannerBody = textMuted;

  return {
    accentScale,
    tintScale,
    neutralScale,
    primary: primaryBg,
    primaryHover,
    primaryPressed,
    secondary: secondaryBg,
    secondaryHover,
    secondaryPressed,
    tertiary: tertiaryText, // text color for tertiary
    tertiaryBorder,
    tertiaryHoverBg,
    tertiaryActiveBg,
    link: linkHex,
    linkHover: linkHoverHex,
    bannerBg,
    bannerBorder,
    bannerTitle,
    bannerBody,
    textOnPrimary,
    textOnSecondary,
    textOnPrimaryHover,
    textOnPrimaryPressed,
    textOnSecondaryHover,
    textOnSecondaryPressed,
  };
}

// ─── Palette Colors (for grid display) ───

export function getPaletteColors(palette: Palette): PaletteColor[] {
  const colors: PaletteColor[] = [];

  // Accent scale
  for (const s of palette.accentScale) {
    colors.push({ label: `Accent ${s.step}`, hex: s.hex, group: "Accent Scale" });
  }

  // Tint scale
  for (const s of palette.tintScale) {
    colors.push({ label: `Tint ${s.step}`, hex: s.hex, group: "Tint Scale" });
  }

  // Neutral scale
  const n = palette.neutralScale;
  colors.push({ label: "Paper", hex: n.paper, group: "Neutral" });
  colors.push({ label: "Surface", hex: n.surface, group: "Neutral" });
  colors.push({ label: "Text Strong", hex: n.textStrong, group: "Neutral" });
  colors.push({ label: "Text Muted", hex: n.textMuted, group: "Neutral" });
  colors.push({ label: "On Dark", hex: n.onDark, group: "Neutral" });
  colors.push({ label: "On Light", hex: n.onLight, group: "Neutral" });

  // Final tokens
  colors.push({ label: "Primary", hex: palette.primary, group: "Tokens" });
  colors.push({ label: "Primary Hover", hex: palette.primaryHover, group: "Tokens" });
  colors.push({ label: "Primary Pressed", hex: palette.primaryPressed, group: "Tokens" });
  colors.push({ label: "Secondary", hex: palette.secondary, group: "Tokens" });
  colors.push({ label: "Secondary Hover", hex: palette.secondaryHover, group: "Tokens" });
  colors.push({ label: "Tertiary Text", hex: palette.tertiary, group: "Tokens" });
  colors.push({ label: "Tertiary Border", hex: palette.tertiaryBorder, group: "Tokens" });
  colors.push({ label: "Link", hex: palette.link, group: "Tokens" });
  colors.push({ label: "Link Hover", hex: palette.linkHover, group: "Tokens" });
  colors.push({ label: "Banner Bg", hex: palette.bannerBg, group: "Tokens" });
  colors.push({ label: "Banner Border", hex: palette.bannerBorder, group: "Tokens" });

  return colors;
}

// ─── AA Validation (14 pairs) ───

export interface ContrastResult {
  label: string;
  fg: string;
  bg: string;
  ratio: number;
  passes: boolean;
}

export function validateAllPairs(palette: Palette): ContrastResult[] {
  const { neutralScale: n } = palette;
  const pairs: [string, string, string][] = [
    // Primary: default, hover, pressed
    ["Primary default", palette.textOnPrimary, palette.primary],
    ["Primary hover", palette.textOnPrimaryHover, palette.primaryHover],
    ["Primary pressed", palette.textOnPrimaryPressed, palette.primaryPressed],
    // Secondary: default, hover, pressed
    ["Secondary default", palette.textOnSecondary, palette.secondary],
    ["Secondary hover", palette.textOnSecondaryHover, palette.secondaryHover],
    ["Secondary pressed", palette.textOnSecondaryPressed, palette.secondaryPressed],
    // Tertiary: text vs paper, hoverBg, activeBg
    ["Tertiary vs paper", palette.tertiary, n.paper],
    ["Tertiary vs hover bg", palette.tertiary, palette.tertiaryHoverBg],
    ["Tertiary vs active bg", palette.tertiary, palette.tertiaryActiveBg],
    // Link: default and hover vs paper
    ["Link vs paper", palette.link, n.paper],
    ["Link hover vs paper", palette.linkHover, n.paper],
    // Banner: title, body, CTA
    ["Banner title", palette.bannerTitle, palette.bannerBg],
    ["Banner body", palette.bannerBody, palette.bannerBg],
    ["Banner CTA", palette.textOnPrimary, palette.primary],
  ];

  return pairs.map(([label, fg, bg]) => {
    const ratio = contrastRatio(fg, bg);
    return { label, fg, bg, ratio, passes: ratio >= 4.5 };
  });
}

export function checkAllContrast(palette: Palette): boolean {
  return validateAllPairs(palette).every((r) => r.passes);
}

// Legacy compat
export function checkPrimaryContrast(palette: Palette): boolean {
  return contrastRatio(palette.primary, palette.textOnPrimary) >= 4.5;
}

export function checkBannerContrast(palette: Palette): boolean {
  return contrastRatio(palette.bannerBg, palette.bannerTitle) >= 4.5;
}

// ─── Exports ───

export const MOODS: Mood[] = ["Calm", "Bold", "Playful", "Serious"];

export const COLOR_DIRECTIONS: ColorDirection[] = [
  "Blue", "Teal", "Green", "Lime", "Yellow",
  "Orange", "Red", "Pink", "Purple", "Neutral",
];

// Direction swatches using OKLCH (accent-500 equivalent)
export const DIRECTION_SWATCHES: Record<ColorDirection, string> = (() => {
  const result: Partial<Record<ColorDirection, string>> = {};
  for (const d of COLOR_DIRECTIONS) {
    result[d] = oklchToHex(0.58, d === "Neutral" ? 0.02 : 0.14, HUE_MAP[d]);
  }
  return result as Record<ColorDirection, string>;
})();
