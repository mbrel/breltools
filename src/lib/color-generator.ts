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
  Bold: 16,
  Playful: 16,
};

// Reduced Playful chroma
const ACCENT_CHROMA_MULT: Record<Mood, number> = {
  Serious: 0.85,
  Calm: 0.82,
  Bold: 1.25,
  Playful: 1.25, // changed
};

const SURFACE_CHROMA_CAP: Record<Mood, number> = {
  Serious: 0.012,
  Calm: 0.014,
  Bold: 0.025,
  Playful: 0.032,
};

const MOOD_L_SHIFT: Record<Mood, number> = {
  Calm: 0.06,
  Bold: 0.04,
  Playful: 0.0,
  Serious: -0.02,
};

// Updated anchors
const MOOD_ANCHOR: Record<Mood, number> = {
  Calm: 350,
  Bold: 600,
  Playful: 400,
  Serious: 750,
};

// Softer neon curve
const NEON_ACCENT_C = [0.02, 0.06, 0.12, 0.18, 0.22, 0.24, 0.22, 0.18, 0.14, 0.10];

const NEON_ANCHOR_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 300,
  Lime: 400,
  Orange: 400,
  Pink: 500,
};

const NEON_HUE_OVERRIDE: Partial<Record<ColorDirection, number>> = {
  Yellow: 98,
  Lime: 138,
  Pink: 355,
  Orange: 55,
};

const ACCENT_L = [0.97, 0.94, 0.90, 0.84, 0.76, 0.68, 0.60, 0.52, 0.42, 0.32];
const ACCENT_C = [0.01, 0.03, 0.06, 0.10, 0.14, 0.16, 0.15, 0.13, 0.10, 0.08];
const ACCENT_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

const TINT_L = [0.98, 0.95, 0.92, 0.88];
const TINT_C = [0.008, 0.012, 0.018, 0.025];
const TINT_STEPS = [50, 100, 200, 300];

// ─── Luminance Category ───

type LuminanceCategory = "dark" | "mid" | "high";

function getLuminanceCategory(bgHex: string): LuminanceCategory {
  const lum = hexLuminance(bgHex);
  if (lum < 0.15) return "dark";
  if (lum > 0.45) return "high"; // changed
  return "mid";
}

// (all helper functions unchanged)

// ─── Main Generator ───

export function generatePalette(mood: Mood, direction: ColorDirection): Palette {
  const isNeon = mood === "Playful";
  const baseHue = HUE_MAP[direction];
  const hue =
    isNeon && NEON_HUE_OVERRIDE[direction] !== undefined
      ? NEON_HUE_OVERRIDE[direction]!
      : baseHue;

  const isNeutralDirection = direction === "Neutral";
  const chromaMult = ACCENT_CHROMA_MULT[mood];
  const surfaceCap = SURFACE_CHROMA_CAP[mood];
  const lShift = MOOD_L_SHIFT[mood];

  const accentScale = generateAccentScale(hue, chromaMult, lShift, isNeutralDirection, isNeon);
  const tintScale = generateTintScale(hue, surfaceCap, isNeutralDirection);
  const neutralScale = generateNeutralScale(hue, isNeutralDirection);

  const { onDark, onLight, paper, textStrong, textMuted } = neutralScale;

  const anchorStep =
    isNeon && NEON_ANCHOR_OVERRIDE[direction] !== undefined
      ? NEON_ANCHOR_OVERRIDE[direction]!
      : MOOD_ANCHOR[mood];

  const anchorIdx = closestStepIdx(accentScale, anchorStep);
  const anchorBg = accentScale[anchorIdx].hex;
  const isHighLum = getLuminanceCategory(anchorBg) === "high";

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

  // Secondary pressed now uses tint
  let secondaryBg = tintScale[2].hex;
  let textOnSecondary = pickForeground(secondaryBg, onDark, onLight);

  let secondaryHover = tintScale[3].hex;
  let textOnSecondaryHover = pickForeground(secondaryHover, onDark, onLight);

  let secondaryPressed = tintScale[3].hex; // changed
  let textOnSecondaryPressed = pickForeground(secondaryPressed, onDark, onLight);

  // Link logic unchanged
  const linkSearchStart = isHighLum ? 8 : 7;
  let linkStep = findPassingStep(accentScale, paper, linkSearchStart, "darker");
  if (!linkStep) linkStep = accentScale[accentScale.length - 1];

  const linkHex = linkStep.hex;
  const linkStepIdx = accentScale.findIndex((s) => s.step === linkStep!.step);
  const linkHoverHex =
    accentScale[Math.min(linkStepIdx + 1, accentScale.length - 1)].hex;

  // Tertiary border derived from text
  let tertiaryText = linkHex;
  const tertiaryHoverBg = tintScale[1].hex;
  const tertiaryActiveBg = tintScale[2].hex;

  const tertiaryBorder = interpolateHex(
    tertiaryText,
    neutralScale.surface,
    0.6
  );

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

// ─── AA Validation fix ───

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
    ["Banner CTA", palette.textOnPrimary, palette.bannerBg], // fixed
  ];

  return pairs.map(([label, fg, bg]) => {
    const ratio = contrastRatio(fg, bg);
    return { label, fg, bg, ratio, passes: ratio >= 4.5 };
  });
}
