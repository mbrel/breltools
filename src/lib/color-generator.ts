
// ─── OKLCH-Based Color Generation Engine (v3) ───
// Luminance-aware accessibility, true-yellow fix, neutral grayscale fix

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
  accentScale: ScaleStep[];
  tintScale: ScaleStep[];
  neutralScale: NeutralScale;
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
  Blue: 250, Teal: 195, Green: 155, Lime: 130, Yellow: 102,
  Orange: 60, Red: 25, Pink: 350, Purple: 300, Neutral: 0,
};

export const MOOD_RADIUS: Record<Mood, number> = {
  Serious: 8,
  Calm: 12,
  Bold: 16,    // Bold now mirrors previous Playful
  Playful: 16,
};

// Mood chroma multiplier
const ACCENT_CHROMA_MULT: Record<Mood, number> = {
  Serious: 0.85,
  Calm: 0.82,
  Bold: 1.25,    // Bold = previous Playful
  Playful: 1.35, // Neon: very high chroma
};

const SURFACE_CHROMA_CAP: Record<Mood, number> = {
  Serious: 0.012,
  Calm: 0.014,
  Bold: 0.025,   // Bold = previous Playful
  Playful: 0.032, // Neon: vibrant surfaces
};

// Mood lightness shift applied during scale generation
const MOOD_L_SHIFT: Record<Mood, number> = {
  Calm: 0.06,
  Bold: 0.04,    // Bold = previous Playful
  Playful: 0.0,  // Neon: no shift, stay at true mid luminance
  Serious: -0.02,
};

// Mood anchor step for primary button
const MOOD_ANCHOR: Record<Mood, number> = {
  Calm: 350,
  Bold: 700,     // Bold = previous Playful
  Playful: 300,  // Neon: default, overridden per-direction below
  Serious: 750,
};

// Neon (Playful) per-direction anchor: pick the step that best represents
// the "true hue" visually — prioritize hue identity over numeric step.
const NEON_ANCHOR_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 300,   // lemon lives at light-mid, not 500 (which goes gold)
  Lime: 400,     // fresh lime is lighter than default 500
  Orange: 400,   // tangerine is brighter than 500
  Pink: 500,     // vivid pink peaks at 500
};

// Neon (Playful) chroma curve — higher saturation throughout
const NEON_ACCENT_C = [0.02, 0.06, 0.12, 0.18, 0.22, 0.24, 0.22, 0.18, 0.14, 0.10];

// ↓ Add it HERE
const HUE_CHROMA_FACTOR: Partial<Record<ColorDirection, number>> = {
  Lime: 0.78,
  Yellow: 0.82,
  Pink: 0.90,
  Red: 0.92,
};

// True-hue overrides for Playful/Neon to prevent drift
const NEON_HUE_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 98,   // lemon, not mustard
  Lime: 138,    // fresh lime, not olive
  Pink: 355,    // vivid pink, not dusty rose
  Orange: 55,   // tangerine, not brown
};

// Rebalanced accent scale (OKLCH L values)
const ACCENT_L = [0.97, 0.94, 0.90, 0.84, 0.76, 0.68, 0.60, 0.52, 0.42, 0.32];
const ACCENT_C = [0.01, 0.03, 0.06, 0.10, 0.14, 0.16, 0.15, 0.13, 0.10, 0.08];
const ACCENT_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

// Tint scale
const TINT_L = [0.98, 0.95, 0.92, 0.88];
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
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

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

// ─── HEX → Luminance (WCAG contrast) ───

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

function hexLuminance(hex: string): number {
  return relativeLuminance(...parseHex(hex));
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(...parseHex(hex1));
  const l2 = relativeLuminance(...parseHex(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ─── Luminance Category ───
// Dynamically determines how to handle text on a given background

type LuminanceCategory = "dark" | "mid" | "high";

function getLuminanceCategory(bgHex: string): LuminanceCategory {
  const lum = hexLuminance(bgHex);
  if (lum < 0.15) return "dark";
  if (lum > 0.45) return "high";
  return "mid";
}

// ─── Scale Generators ───

function generateAccentScale(
  hue: number,
  chromaMultiplier: number,
  lightnessShift: number,
  isNeutralDirection: boolean,
  isNeon: boolean = false,
  direction: ColorDirection,
): ScaleStep[] {
  return ACCENT_STEPS.map((step, i) => {
    const L = clamp(ACCENT_L[i] + lightnessShift, 0.10, 0.99);
    const baseC = isNeon ? NEON_ACCENT_C[i] : ACCENT_C[i];
    const hueFactor = HUE_CHROMA_FACTOR[direction] ?? 1;
    const C = isNeutralDirection ? 0.005 : baseC * chromaMultiplier * hueFactor;
    return { step, hex: oklchToHex(L, C, isNeutralDirection ? 0 : hue) };
  });
}

function generateTintScale(
  hue: number,
  chromaCap: number,
  isNeutralDirection: boolean,
): ScaleStep[] {
  return TINT_STEPS.map((step, i) => ({
    step,
    hex: oklchToHex(
      TINT_L[i],
      isNeutralDirection ? 0.002 : Math.min(TINT_C[i], chromaCap),
      isNeutralDirection ? 0 : hue,
    ),
  }));
}

function generateNeutralScale(hue: number, isNeutralDirection: boolean): NeutralScale {
  if (isNeutralDirection) {
    // Pure grayscale — zero chroma, no hue inheritance
    return {
      paper: oklchToHex(0.965, 0, 0),
      surface: oklchToHex(0.985, 0, 0),
      textStrong: oklchToHex(0.20, 0, 0),
      textMuted: oklchToHex(0.40, 0, 0),
      onDark: oklchToHex(0.96, 0, 0),
      onLight: oklchToHex(0.18, 0, 0),
    };
  }
  const nc = 0.008;
  return {
    paper: oklchToHex(0.965, nc, hue),
    surface: oklchToHex(0.985, nc * 0.5, hue),
    textStrong: oklchToHex(0.20, 0.012, hue),
    textMuted: oklchToHex(0.40, 0.010, hue),
    onDark: oklchToHex(0.96, nc * 0.6, hue),
    onLight: oklchToHex(0.18, 0.015, hue),
  };
}

// ─── Contrast Helpers ───

/**
 * Luminance-aware foreground selection.
 * For high-luminance backgrounds: always prefer onLight (dark text).
 * For dark backgrounds: always prefer onDark (light text).
 * For mid: pick best.
 */
function pickForeground(bg: string, onDark: string, onLight: string): string {
  const cat = getLuminanceCategory(bg);

  if (cat === "high") {
    // High luminance bg → always dark text
    if (contrastRatio(onLight, bg) >= 4.5) return onLight;
    // fallback
    return contrastRatio(onLight, bg) >= contrastRatio(onDark, bg) ? onLight : onDark;
  }

  if (cat === "dark") {
    // Dark bg → always light text
    if (contrastRatio(onDark, bg) >= 4.5) return onDark;
    return contrastRatio(onDark, bg) >= contrastRatio(onLight, bg) ? onDark : onLight;
  }

  // Mid: pick whichever passes, prefer onDark
  const crDark = contrastRatio(onDark, bg);
  const crLight = contrastRatio(onLight, bg);
  if (crDark >= 4.5 && crLight >= 4.5) return onDark;
  if (crDark >= 4.5) return onDark;
  if (crLight >= 4.5) return onLight;
  return crDark >= crLight ? onDark : onLight;
}

function interpolateHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const lerp = (x: number, y: number) => Math.round(x + (y - x) * t);
  const hex = (v: number) => clamp(v, 0, 255).toString(16).padStart(2, "0");
  return `#${hex(lerp(r1, r2))}${hex(lerp(g1, g2))}${hex(lerp(b1, b2))}`.toUpperCase();
}

function getAccentAtStep(scale: ScaleStep[], targetStep: number): string {
  const exact = scale.find((s) => s.step === targetStep);
  if (exact) return exact.hex;

  for (let i = 0; i < scale.length - 1; i++) {
    if (scale[i].step <= targetStep && scale[i + 1].step >= targetStep) {
      const t = (targetStep - scale[i].step) / (scale[i + 1].step - scale[i].step);
      return interpolateHex(scale[i].hex, scale[i + 1].hex, t);
    }
  }
  return scale[scale.length - 1].hex;
}

function closestStepIdx(scale: ScaleStep[], targetStep: number): number {
  for (let i = 0; i < scale.length; i++) {
    if (scale[i].step >= targetStep) return i;
  }
  return scale.length - 1;
}

/**
 * Resolve button background with strict accessibility.
 * For high-luminance accents: hover darkens (not lightens).
 * Re-runs foreground selection after every bg adjustment.
 */
function resolveButtonBg(
  scale: ScaleStep[],
  startIdx: number,
  onDark: string,
  onLight: string,
  preferDarkerHover: boolean,
): { bgHex: string; fgHex: string; idx: number } {
  const startBg = scale[startIdx].hex;
  const startFg = pickForeground(startBg, onDark, onLight);
  if (contrastRatio(startFg, startBg) >= 4.5) {
    return { bgHex: startBg, fgHex: startFg, idx: startIdx };
  }

  // Search order depends on luminance category
  const maxReach = scale.length;
  for (let delta = 1; delta < maxReach; delta++) {
    // For high-luminance: try darker first; otherwise lighter first
    const firstIdx = preferDarkerHover ? startIdx + delta : startIdx - delta;
    const secondIdx = preferDarkerHover ? startIdx - delta : startIdx + delta;

    if (firstIdx >= 0 && firstIdx < scale.length) {
      const bg = scale[firstIdx].hex;
      const fg = pickForeground(bg, onDark, onLight);
      if (contrastRatio(fg, bg) >= 4.5) {
        return { bgHex: bg, fgHex: fg, idx: firstIdx };
      }
    }
    if (secondIdx >= 0 && secondIdx < scale.length) {
      const bg = scale[secondIdx].hex;
      const fg = pickForeground(bg, onDark, onLight);
      if (contrastRatio(fg, bg) >= 4.5) {
        return { bgHex: bg, fgHex: fg, idx: secondIdx };
      }
    }
  }

  return { bgHex: startBg, fgHex: startFg, idx: startIdx };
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
  const isNeon = mood === "Playful";
  const baseHue = HUE_MAP[direction];
  // Apply true-hue overrides for Neon mode
  const hue = (isNeon && NEON_HUE_OVERRIDE[direction] !== undefined)
    ? NEON_HUE_OVERRIDE[direction]!
    : baseHue;
  const isNeutralDirection = direction === "Neutral";
  const chromaMult = ACCENT_CHROMA_MULT[mood];
  const surfaceCap = SURFACE_CHROMA_CAP[mood];
  const lShift = MOOD_L_SHIFT[mood];

  const accentScale = generateAccentScale(hue, chromaMult, lShift, isNeutralDirection, isNeon, direction);
  const tintScale = generateTintScale(hue, surfaceCap, isNeutralDirection);
  const neutralScale = generateNeutralScale(hue, isNeutralDirection);

  const { onDark, onLight, paper, textStrong, textMuted } = neutralScale;

  // ─── Detect luminance category of the anchor for directional logic ───
  // Neon mode: use per-direction anchor to preserve true hue identity
  const anchorStep = (isNeon && NEON_ANCHOR_OVERRIDE[direction] !== undefined)
    ? NEON_ANCHOR_OVERRIDE[direction]!
    : MOOD_ANCHOR[mood];
  const anchorIdx = closestStepIdx(accentScale, anchorStep);
  const anchorBg = accentScale[anchorIdx].hex;
  const isHighLum = getLuminanceCategory(anchorBg) === "high";

  // ─── Primary Button ───
  const resolved = resolveButtonBg(accentScale, anchorIdx, onDark, onLight, isHighLum);
  const primaryIdx = resolved.idx;
  const primaryBg = resolved.bgHex;
  const textOnPrimary = resolved.fgHex;

  // Hover/Pressed: for high-luminance accents, darken; otherwise darken too
  const hoverIdx = Math.min(primaryIdx + 1, accentScale.length - 1);
  const pressedIdx = Math.min(primaryIdx + 2, accentScale.length - 1);
  const hoverResolved = resolveButtonBg(accentScale, hoverIdx, onDark, onLight, isHighLum);
  const pressedResolved = resolveButtonBg(accentScale, pressedIdx, onDark, onLight, isHighLum);
  const primaryHover = hoverResolved.bgHex;
  const primaryPressed = pressedResolved.bgHex;
  const textOnPrimaryHover = hoverResolved.fgHex;
  const textOnPrimaryPressed = pressedResolved.fgHex;

  // ─── Secondary Button ───
  let secondaryBg = tintScale[2].hex;
  let textOnSecondary = pickForeground(secondaryBg, onDark, onLight);
  if (contrastRatio(textOnSecondary, secondaryBg) < 4.5) {
    secondaryBg = tintScale[1].hex;
    textOnSecondary = pickForeground(secondaryBg, onDark, onLight);
    if (contrastRatio(textOnSecondary, secondaryBg) < 4.5) {
      secondaryBg = tintScale[0].hex;
      textOnSecondary = pickForeground(secondaryBg, onDark, onLight);
    }
  }
  let secondaryHover = tintScale[3].hex;
  let textOnSecondaryHover = pickForeground(secondaryHover, onDark, onLight);
  if (contrastRatio(textOnSecondaryHover, secondaryHover) < 4.5) {
    secondaryHover = tintScale[2].hex;
    textOnSecondaryHover = pickForeground(secondaryHover, onDark, onLight);
  }
  let secondaryPressed = tintScale[3].hex;
  let textOnSecondaryPressed = pickForeground(secondaryPressed, onDark, onLight);
  if (contrastRatio(textOnSecondaryPressed, secondaryPressed) < 4.5) {
    secondaryPressed = tintScale[2].hex;
    textOnSecondaryPressed = pickForeground(secondaryPressed, onDark, onLight);
  }


  // ─── Link: darkest accent passing 4.5:1 vs paper ───
  // For high-luminance hues, start searching from 800+ to ensure dark enough links
  const linkSearchStart = isHighLum ? 8 : 7;
  let linkStep = findPassingStep(accentScale, paper, linkSearchStart, "darker");
  if (!linkStep) linkStep = findPassingStep(accentScale, paper, 7, "darker");
  if (!linkStep) linkStep = accentScale[accentScale.length - 1];
  const linkHex = linkStep.hex;
  const linkStepIdx = accentScale.findIndex((s) => s.step === linkStep!.step);
  const linkHoverIdx = Math.min(linkStepIdx + 1, accentScale.length - 1);
  const linkHoverHex = accentScale[linkHoverIdx].hex;

  // Validate link hover also passes vs paper
  let finalLinkHover = linkHoverHex;
  if (contrastRatio(finalLinkHover, paper) < 4.5) {
    finalLinkHover = linkHex; // fallback to same as default
  }

 // ─── Tertiary ───
  const tertiaryHoverBg = tintScale[1].hex;
  const tertiaryActiveBg = tintScale[2].hex;
  
  let tertiaryText = linkHex;
  
  // Strict: validate vs paper, hover bg, active bg
  if (contrastRatio(tertiaryText, paper) < 4.5) {
    const passing = findPassingStep(accentScale, paper, 7, "darker");
    if (passing) tertiaryText = passing.hex;
  }
  if (contrastRatio(tertiaryText, tertiaryHoverBg) < 4.5) {
    const passing = findPassingStep(accentScale, tertiaryHoverBg, 8, "darker");
    if (passing) tertiaryText = passing.hex;
  }
  if (contrastRatio(tertiaryText, tertiaryActiveBg) < 4.5) {
    const passing = findPassingStep(accentScale, tertiaryActiveBg, 8, "darker");
    if (passing) tertiaryText = passing.hex;
  }
  
  // Derive border from resolved text (less sharp, more elegant)
  const tertiaryBorder = interpolateHex(
    tertiaryText,
    neutralScale.surface,
    0.6
  );


  // ─── Banner ───
  const bannerBg = tintScale[0].hex;
  const bannerBorder = tintScale[2].hex;
  const bannerTitle = textStrong;
  let bannerBody = textMuted;
  if (contrastRatio(bannerBody, bannerBg) < 4.5) {
    bannerBody = textStrong;
  }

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
    tertiary: tertiaryText,
    tertiaryBorder,
    tertiaryHoverBg,
    tertiaryActiveBg,
    link: linkHex,
    linkHover: finalLinkHover,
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

  for (const s of palette.accentScale) {
    colors.push({ label: `Accent ${s.step}`, hex: s.hex, group: "Accent Scale" });
  }
  for (const s of palette.tintScale) {
    colors.push({ label: `Tint ${s.step}`, hex: s.hex, group: "Tint Scale" });
  }

  const n = palette.neutralScale;
  colors.push({ label: "Paper", hex: n.paper, group: "Neutral" });
  colors.push({ label: "Surface", hex: n.surface, group: "Neutral" });
  colors.push({ label: "Text Strong", hex: n.textStrong, group: "Neutral" });
  colors.push({ label: "Text Muted", hex: n.textMuted, group: "Neutral" });
  colors.push({ label: "On Dark", hex: n.onDark, group: "Neutral" });
  colors.push({ label: "On Light", hex: n.onLight, group: "Neutral" });

  colors.push({ label: "Primary", hex: palette.primary, group: "Tokens" });
  colors.push({ label: "Primary Hover", hex: palette.primaryHover, group: "Tokens" });
  colors.push({ label: "Primary Pressed", hex: palette.primaryPressed, group: "Tokens" });
  colors.push({ label: "Secondary", hex: palette.secondary, group: "Tokens" });
  colors.push({ label: "Secondary Hover", hex: palette.secondaryHover, group: "Tokens" });
  colors.push({ label: "Secondary Pressed", hex: palette.secondaryPressed, group: "Tokens" });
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
    ["Primary default", palette.textOnPrimary, palette.primary],
    ["Primary hover", palette.textOnPrimaryHover, palette.primaryHover],
    ["Primary pressed", palette.textOnPrimaryPressed, palette.primaryPressed],
    ["Secondary default", palette.textOnSecondary, palette.secondary],
    ["Secondary hover", palette.textOnSecondaryHover, palette.secondaryHover],
    ["Secondary pressed", palette.textOnSecondaryPressed, palette.secondaryPressed],
    ["Tertiary vs paper", palette.tertiary, n.paper],
    ["Tertiary vs hover bg", palette.tertiary, palette.tertiaryHoverBg],
    ["Tertiary vs active bg", palette.tertiary, palette.tertiaryActiveBg],
    ["Link vs paper", palette.link, n.paper],
    ["Link hover vs paper", palette.linkHover, n.paper],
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

export const DIRECTION_SWATCHES: Record<ColorDirection, string> = (() => {
  const result: Partial<Record<ColorDirection, string>> = {};
  for (const d of COLOR_DIRECTIONS) {
    // accent-500 equivalent (L=0.68), vibrant mid-range
    result[d] = oklchToHex(0.68, d === "Neutral" ? 0.02 : 0.16, HUE_MAP[d]);
  }
  return result as Record<ColorDirection, string>;
})();
