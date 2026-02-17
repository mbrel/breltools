
// ─── OKLCH-Based Color Generation Engine (v3) ───
// Luminance-aware accessibility, true-yellow fix, neutral grayscale fix

export type Mood = "Calm" | "Bold" | "Playful" | "Serious" | "None";
export type ColorDirection =
  | "Blue" | "Teal" | "Green" | "Lime" | "Yellow"
  | "Orange" | "Red" | "Pink" | "Purple" | "Neutral" | "Custom";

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
  colorAdjusted?: boolean;
  adjustmentNote?: string;
}

// ─── Constants ───

const HUE_MAP: Record<Exclude<ColorDirection, "Custom">, number> = {
  Blue: 250, Teal: 195, Green: 155, Lime: 130, Yellow: 102,
  Orange: 60, Red: 25, Pink: 350, Purple: 300, Neutral: 0,
};

export const MOODS: Mood[] = ["Calm", "Bold", "Playful", "Serious", "None"];

export const COLOR_DIRECTIONS: ColorDirection[] = [
  "Blue", "Teal", "Green", "Lime", "Yellow",
  "Orange", "Red", "Pink", "Purple", "Neutral",
];

export const MOOD_RADIUS: Record<Mood, number> = {
  Serious: 8,
  Calm: 12,
  Bold: 16,
  Playful: 16,
  None: 12,
};

// Mood chroma multiplier
const ACCENT_CHROMA_MULT: Record<Mood, number> = {
  Serious: 0.85,
  Calm: 0.82,
  Bold: 1.25,
  Playful: 1.15,
  None: 1.0,
};

const SURFACE_CHROMA_CAP: Record<Mood, number> = {
  Serious: 0.012,
  Calm: 0.014,
  Bold: 0.025,
  Playful: 0.032,
  None: 0.018,
};

// Mood lightness shift applied during scale generation
const MOOD_L_SHIFT: Record<Mood, number> = {
  Calm: 0.06,
  Bold: 0.04,
  Playful: 0.0,
  Serious: -0.02,
  None: 0.0,
};

// Mood anchor step for primary button
const MOOD_ANCHOR: Record<Mood, number> = {
  Calm: 350,
  Bold: 700,
  Playful: 300,
  Serious: 750,
  None: 500,
};

// Neon (Playful) per-direction anchor
const NEON_ANCHOR_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 300,
  Lime: 300,
  Orange: 400,
  Pink: 300,
};

// Neon (Playful) chroma curve
const NEON_ACCENT_C = [0.02, 0.06, 0.12, 0.18, 0.22, 0.24, 0.22, 0.18, 0.14, 0.10];

const HUE_CHROMA_FACTOR: Partial<Record<ColorDirection, number>> = {
  Lime: 0.78,
  Yellow: 0.82,
  Pink: 0.90,
  Red: 0.92,
};

// True-hue overrides for Playful/Neon
const NEON_HUE_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 98,
  Lime: 138,
  Pink: 355,
  Orange: 55,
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

// ─── HEX → OKLCH Conversion ───

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearRgbToOklab(r: number, g: number, b: number): [number, number, number] {
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
  ];
}

export function hexToOklch(hex: string): [number, number, number] {
  const [r, g, b] = parseHex(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  const [okL, okA, okB] = linearRgbToOklab(lr, lg, lb);
  const C = Math.sqrt(okA * okA + okB * okB);
  let h = (Math.atan2(okB, okA) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [okL, C, h];
}

// ─── HEX → Luminance (WCAG contrast) ───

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

type LuminanceCategory = "dark" | "mid" | "high";

function getLuminanceCategory(bgHex: string): LuminanceCategory {
  const lum = hexLuminance(bgHex);
  if (lum < 0.15) return "dark";
  if (lum > 0.52) return "high";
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

// ─── Custom Accent Scale Generator ───
// Places the custom color at its natural luminance position and generates
// the rest of the scale around it, preserving hue.

function findClosestLuminanceIndex(L0: number): number {
  let closest = 0;
  let minDist = Math.abs(ACCENT_L[0] - L0);
  for (let i = 1; i < ACCENT_L.length; i++) {
    const dist = Math.abs(ACCENT_L[i] - L0);
    if (dist < minDist) {
      minDist = dist;
      closest = i;
    }
  }
  return closest;
}

function generateCustomAccentScale(
  customHex: string,
  chromaMultiplier: number,
  lightnessShift: number,
): ScaleStep[] {
  const [L0, C0, h0] = hexToOklch(customHex);
  const anchorIndex = findClosestLuminanceIndex(L0);

  return ACCENT_STEPS.map((step, i) => {
    if (i === anchorIndex) {
      // Insert the exact custom color at anchor position
      return { step, hex: customHex.toUpperCase() };
    }
    const delta = i - anchorIndex;
    const L = clamp(L0 + delta * 0.08 + lightnessShift, 0.10, 0.99);
    const C = clamp((C0 + delta * -0.02) * chromaMultiplier, 0, 0.4);
    return { step, hex: oklchToHex(L, C, h0) };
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

function pickForeground(bg: string, onDark: string, onLight: string): string {
  const cat = getLuminanceCategory(bg);

  if (cat === "high") {
    if (contrastRatio(onLight, bg) >= 4.5) return onLight;
    return contrastRatio(onLight, bg) >= contrastRatio(onDark, bg) ? onLight : onDark;
  }

  if (cat === "dark") {
    if (contrastRatio(onDark, bg) >= 4.5) return onDark;
    return contrastRatio(onDark, bg) >= contrastRatio(onLight, bg) ? onDark : onLight;
  }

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

  const maxReach = scale.length;
  for (let delta = 1; delta < maxReach; delta++) {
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

function resolveButtonBgDirectional(
  scale: ScaleStep[],
  startIdx: number,
  onDark: string,
  onLight: string,
  direction: "lighter" | "darker",
): { bgHex: string; fgHex: string; idx: number } {
  const startBg = scale[startIdx].hex;
  const startFg = pickForeground(startBg, onDark, onLight);
  if (contrastRatio(startFg, startBg) >= 4.5) {
    return { bgHex: startBg, fgHex: startFg, idx: startIdx };
  }

  const step = direction === "darker" ? 1 : -1;
  for (let i = startIdx + step; i >= 0 && i < scale.length; i += step) {
    const bg = scale[i].hex;
    const fg = pickForeground(bg, onDark, onLight);
    if (contrastRatio(fg, bg) >= 4.5) {
      return { bgHex: bg, fgHex: fg, idx: i };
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

// ─── Core Palette Builder ───

function buildPaletteCore(
  hue: number,
  chromaMult: number,
  surfaceCap: number,
  lShift: number,
  isNeutralDirection: boolean,
  isNeon: boolean,
  direction: ColorDirection,
  mood: Mood,
): Palette {
  const accentScale = generateAccentScale(hue, chromaMult, lShift, isNeutralDirection, isNeon, direction);
  const tintScale = generateTintScale(hue, surfaceCap, isNeutralDirection);
  const neutralScale = generateNeutralScale(hue, isNeutralDirection);

  const { onDark, onLight, paper, textStrong, textMuted } = neutralScale;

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

  // ─── Link ───
  const linkSearchStart = isHighLum ? 8 : 7;
  let linkStep = findPassingStep(accentScale, paper, linkSearchStart, "darker");
  if (!linkStep) linkStep = findPassingStep(accentScale, paper, 7, "darker");
  if (!linkStep) linkStep = accentScale[accentScale.length - 1];
  const linkHex = linkStep.hex;
  const linkStepIdx = accentScale.findIndex((s) => s.step === linkStep!.step);
  const linkHoverIdx = Math.min(linkStepIdx + 1, accentScale.length - 1);
  const linkHoverHex = accentScale[linkHoverIdx].hex;

  let finalLinkHover = linkHoverHex;
  if (contrastRatio(finalLinkHover, paper) < 4.5) {
    finalLinkHover = linkHex;
  }

  // ─── Tertiary ───
  const tertiaryHoverBg = tintScale[1].hex;
  const tertiaryActiveBg = tintScale[2].hex;

  let tertiaryText = linkHex;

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

// ─── Custom Palette Builder ───
// Tries customHex as primary first, then finds closest passing variant.
// Uses generateCustomAccentScale to place customHex at its natural position.

function buildCustomPalette(
  customHex: string,
  mood: Mood,
  chromaMult: number,
  surfaceCap: number,
  lShift: number,
): Palette {
  const [L0, C0, h0] = hexToOklch(customHex);

  // ─── CRITICAL FIX: Generate standard scale with custom hue, not custom-positioned scale ───
  const isNone = mood === "None";
  const isNeon = mood === "Playful";
  
  // ─── Different scale generation for Mood vs No Mood ───
  let accentScale: ScaleStep[];
  
  if (isNone) {
    // NO MOOD: Use custom-positioned scale (preserves exact color)
    accentScale = generateCustomAccentScale(customHex, chromaMult, lShift);
  } else {
    // WITH MOOD: Use standard scale with custom hue (enables mood differentiation)
    accentScale = generateAccentScale(h0, chromaMult, lShift, false, isNeon, "Custom");
  }
  
  const tintScale = generateTintScale(h0, surfaceCap, false);
  const neutralScale = generateNeutralScale(h0, false);
  const { onDark, onLight, paper, textStrong, textMuted } = neutralScale;

  let primaryBg: string;
  let textOnPrimary: string;
  let primaryIdx: number;
  let colorAdjusted = false;

  if (mood === "None") {
    // ─── Custom + No Mood: preserve exact custom color ───
    const textColor = pickForeground(customHex, onDark, onLight);
    const directContrast = contrastRatio(textColor, customHex);
    const anchorIndex = findClosestLuminanceIndex(L0);
  
    if (directContrast >= 4.5) {
      // Use exact custom color
      primaryBg = customHex.toUpperCase();
      textOnPrimary = textColor;
      primaryIdx = anchorIndex;
    } else {
      // Custom color doesn't pass contrast - find nearest in scale that does
      colorAdjusted = true;
      let bestIdx = anchorIndex;
      let bestDist = Infinity;
      let bestBg = accentScale[anchorIndex].hex;
      let bestFg = textColor;
  
      for (let i = 0; i < accentScale.length; i++) {
        const bg = accentScale[i].hex;
        const fg = pickForeground(bg, onDark, onLight);
        if (contrastRatio(fg, bg) >= 4.5) {
          const dist = Math.abs(i - anchorIndex);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
            bestBg = bg;
            bestFg = fg;
          }
        }
      }

      primaryBg = bestBg;
      textOnPrimary = bestFg;
      primaryIdx = bestIdx;
    }
  } else {
    // ─── Custom + Mood: use standard mood anchors ───
    const anchorStep = MOOD_ANCHOR[mood as Exclude<Mood, "None">];
    const targetIdx = closestStepIdx(accentScale, anchorStep);
    
    const moodDirection: Record<Exclude<Mood, "None">, "lighter" | "darker"> = {
      Calm: "lighter",
      Playful: "lighter",
      Bold: "darker",
      Serious: "darker",
    };
    
    const resolved = resolveButtonBgDirectional(
      accentScale,
      targetIdx,
      onDark,
      onLight,
      moodDirection[mood as Exclude<Mood, "None">]
    );
    
    primaryBg = resolved.bgHex;
    textOnPrimary = resolved.fgHex;
    primaryIdx = resolved.idx;
    
    if (resolved.idx !== targetIdx) {
      colorAdjusted = true;
    }
  }


  // ─── Hover/Pressed: use existing resolveButtonBg logic ───
  const isHighLum = getLuminanceCategory(primaryBg) === "high";
  const hoverIdx = Math.min(primaryIdx + 1, accentScale.length - 1);
  const pressedIdx = Math.min(primaryIdx + 2, accentScale.length - 1);

  let hoverResolved: { bgHex: string; fgHex: string; idx: number };
  let pressedResolved: { bgHex: string; fgHex: string; idx: number };

  if (mood !== "None") {
    const moodDir: Record<Exclude<Mood, "None">, "lighter" | "darker"> = {
      Calm: "lighter",
      Playful: "lighter",
      Bold: "darker",
      Serious: "darker",
    };
    hoverResolved = resolveButtonBgDirectional(accentScale, hoverIdx, onDark, onLight, moodDir[mood as Exclude<Mood, "None">]);
    pressedResolved = resolveButtonBgDirectional(accentScale, pressedIdx, onDark, onLight, moodDir[mood as Exclude<Mood, "None">]);
  } else {
    hoverResolved = resolveButtonBg(accentScale, hoverIdx, onDark, onLight, isHighLum);
    pressedResolved = resolveButtonBg(accentScale, pressedIdx, onDark, onLight, isHighLum);
  }

  // ─── Secondary (same logic as buildPaletteCore) ───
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

  // ─── OKLCH darker variant fallback (custom only) ───
  // When no accent step passes contrast, generate a darker variant preserving hue.
  function derivePassingVariant(bgHex: string): string {
    let [L, C, h] = hexToOklch(customHex);
    // Apply mood chroma multiplier before fallback loop
    C = C * chromaMult;
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = oklchToHex(L, Math.max(0, C), h);
      if (contrastRatio(candidate, bgHex) >= 4.5) return candidate;
      L -= 0.04;
      C = Math.max(0, C - 0.01);
      if (L < 0.05) break;
    }
    // Last resort: very dark version of same hue
    return oklchToHex(0.15, Math.max(0, C), h);
  }

  // ─── Link ───
  const linkSearchStart = isHighLum ? 8 : 7;
  let linkStep = findPassingStep(accentScale, paper, linkSearchStart, "darker");
  if (!linkStep) linkStep = findPassingStep(accentScale, paper, 7, "darker");
  let linkHex: string;
  if (linkStep) {
    linkHex = linkStep.hex;
  } else {
    // No accent step passes → derive darker variant from custom hue
    linkHex = derivePassingVariant(paper);
  }
  const linkStepIdx = linkStep
    ? accentScale.findIndex((s) => s.step === linkStep!.step)
    : accentScale.length - 1;
  const linkHoverIdx = Math.min(linkStepIdx + 1, accentScale.length - 1);
  const linkHoverHex = accentScale[linkHoverIdx].hex;
  let finalLinkHover = linkHoverHex;
  if (contrastRatio(finalLinkHover, paper) < 4.5) {
    finalLinkHover = linkHex;
  }

  // ─── Tertiary ───
  const tertiaryHoverBg = tintScale[1].hex;
  const tertiaryActiveBg = tintScale[2].hex;
  let tertiaryText = linkHex;
  if (contrastRatio(tertiaryText, paper) < 4.5) {
    const passing = findPassingStep(accentScale, paper, 7, "darker");
    tertiaryText = passing ? passing.hex : derivePassingVariant(paper);
  }
  if (contrastRatio(tertiaryText, tertiaryHoverBg) < 4.5) {
    const passing = findPassingStep(accentScale, tertiaryHoverBg, 8, "darker");
    tertiaryText = passing ? passing.hex : derivePassingVariant(tertiaryHoverBg);
  }
  if (contrastRatio(tertiaryText, tertiaryActiveBg) < 4.5) {
    const passing = findPassingStep(accentScale, tertiaryActiveBg, 8, "darker");
    tertiaryText = passing ? passing.hex : derivePassingVariant(tertiaryActiveBg);
  }
  const tertiaryBorder = interpolateHex(tertiaryText, neutralScale.surface, 0.6);

  // ─── Banner (same logic as buildPaletteCore) ───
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
    primaryHover: hoverResolved.bgHex,
    primaryPressed: pressedResolved.bgHex,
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
    textOnPrimaryHover: hoverResolved.fgHex,
    textOnPrimaryPressed: pressedResolved.fgHex,
    textOnSecondaryHover,
    textOnSecondaryPressed,
    colorAdjusted,
    adjustmentNote: colorAdjusted
      ? "Color adjusted to meet accessibility"
      : "Generated from selected colour",
  };
}

// ─── Main Generator ───

export function generatePalette(
  mood: Mood,
  direction: ColorDirection,
  customHex?: string,
): Palette {
  const isNone = mood === "None";
  const isNeon = mood === "Playful";
  const isCustom = direction === "Custom";
  const isNeutralDirection = direction === "Neutral";

  // ─── Non-custom directions: unchanged logic ───
  if (!isCustom) {
    const baseHue = HUE_MAP[direction as Exclude<ColorDirection, "Custom">];
    const hue = (isNeon && NEON_HUE_OVERRIDE[direction] !== undefined)
      ? NEON_HUE_OVERRIDE[direction]!
      : baseHue;
    const chromaMult = isNone ? 1.0 : ACCENT_CHROMA_MULT[mood];
    const surfaceCap = isNone ? 0.018 : SURFACE_CHROMA_CAP[mood];
    const lShift = isNone ? 0.0 : MOOD_L_SHIFT[mood];
    return buildPaletteCore(
      hue, chromaMult, surfaceCap, lShift,
      isNeutralDirection, isNeon, direction, mood,
    );
  }

  // ─── Custom direction ───
  const hex = customHex || "#3366FF"; // fallback
  const chromaMult = isNone ? 1.0 : ACCENT_CHROMA_MULT[mood];
  const surfaceCap = isNone ? 0.018 : SURFACE_CHROMA_CAP[mood];
  
  // Disable global luminance shift for Custom + Mood
  let lShift = isNone ? 0.0 : MOOD_L_SHIFT[mood];
  
  if (!isNone) {
    lShift = 0;
  }
  
  const palette = buildCustomPalette(hex, mood, chromaMult, surfaceCap, lShift);

  // ─── Accessibility adjustment loop (all custom modes) ───
  if (checkAllContrast(palette)) {
    return palette;
  }

  // If initial palette doesn't fully pass, iteratively adjust
  let currentChromaMult = chromaMult;
  let currentLShift = lShift;

  for (let attempt = 0; attempt < 30; attempt++) {
    // Reduce chroma first, then adjust luminance
    if (currentChromaMult > 0.05) {
      currentChromaMult = Math.max(0, currentChromaMult - 0.05);
    } else {
      // Mood-aware luminance adjustment direction
      if (mood === "Calm" || mood === "Playful") {
        currentLShift += 0.02;
      } else if (mood === "Bold" || mood === "Serious") {
        currentLShift -= 0.02;
      } else {
        currentLShift -= 0.02;
      }
    }

    const adjusted = buildCustomPalette(hex, mood, currentChromaMult, surfaceCap, currentLShift);
    if (checkAllContrast(adjusted)) {
      return {
        ...adjusted,
        colorAdjusted: true,
        adjustmentNote: "Color adjusted to meet accessibility",
      };
    }
  }

  // Fallback: best effort
  const fallback = buildCustomPalette(hex, mood, currentChromaMult, surfaceCap, currentLShift);
  return {
    ...fallback,
    colorAdjusted: true,
    adjustmentNote: "Color adjusted to meet accessibility",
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

export const DIRECTION_SWATCHES: Record<ColorDirection, string> = (() => {
  const result: Partial<Record<ColorDirection, string>> = {};
  for (const d of COLOR_DIRECTIONS) {
    result[d] = oklchToHex(0.68, d === "Neutral" ? 0.02 : 0.16, HUE_MAP[d as Exclude<ColorDirection, "Custom">] ?? 0);
  }
  // Custom gets a neutral gray placeholder — UI renders it differently
  result["Custom"] = "#808080";
  return result as Record<ColorDirection, string>;
})();
