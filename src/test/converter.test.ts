import { describe, it, expect } from "vitest";
import {
  convert,
  CSSProperty,
  SPACING_SCALE,
  RADIUS_SCALE,
  FONT_SIZE_SCALE,
  LINE_HEIGHT_NUMERIC_SCALE,
  LETTER_SPACING_SCALE,
} from "@/lib/converter";

const TEST_VALUES = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 27, 32, 40, 48, 50, 64];

// ── Helpers ──

function findClosestKey(scale: Record<string, number>, target: number): [string, number] {
  let bestKey = "0";
  let bestDiff = Infinity;
  for (const [key, val] of Object.entries(scale)) {
    const diff = Math.abs(val - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestKey = key;
    }
  }
  return [bestKey, scale[bestKey]];
}

// ── Spacing properties ──

const SPACING_PROPS: { prop: CSSProperty; prefix: string }[] = [
  { prop: "gap", prefix: "gap" },
  { prop: "margin", prefix: "m" },
  { prop: "margin-top", prefix: "mt" },
  { prop: "margin-right", prefix: "mr" },
  { prop: "margin-bottom", prefix: "mb" },
  { prop: "margin-left", prefix: "ml" },
  { prop: "margin-block", prefix: "my" },
  { prop: "margin-inline", prefix: "mx" },
  { prop: "padding", prefix: "p" },
  { prop: "padding-top", prefix: "pt" },
  { prop: "padding-right", prefix: "pr" },
  { prop: "padding-bottom", prefix: "pb" },
  { prop: "padding-left", prefix: "pl" },
  { prop: "padding-block", prefix: "py" },
  { prop: "padding-inline", prefix: "px" },
  { prop: "width", prefix: "w" },
  { prop: "height", prefix: "h" },
];

describe("Spacing / sizing conversions", () => {
  for (const { prop, prefix } of SPACING_PROPS) {
    describe(prop, () => {
      for (const px of TEST_VALUES) {
        it(`${px}px`, () => {
          const result = convert(prop, px)!;
          const [key, matched] = findClosestKey(SPACING_SCALE, px);
          expect(result.closestClass).toBe(`${prefix}-${key}`);
          expect(result.matchedPx).toBe(matched);
          expect(result.arbitraryClass).toBe(`${prefix}-[${px}px]`);
        });
      }
    });
  }
});

// ── Negative margin ──

const MARGIN_PROPS: { prop: CSSProperty; prefix: string }[] = [
  { prop: "margin", prefix: "m" },
  { prop: "margin-top", prefix: "mt" },
  { prop: "margin-right", prefix: "mr" },
  { prop: "margin-bottom", prefix: "mb" },
  { prop: "margin-left", prefix: "ml" },
  { prop: "margin-block", prefix: "my" },
  { prop: "margin-inline", prefix: "mx" },
];

describe("Negative margin conversions", () => {
  for (const { prop, prefix } of MARGIN_PROPS) {
    describe(prop, () => {
      for (const px of TEST_VALUES.filter((v) => v > 0)) {
        it(`-${px}px`, () => {
          const result = convert(prop, -px)!;
          const [key, matched] = findClosestKey(SPACING_SCALE, px);
          expect(result.closestClass).toBe(`-${prefix}-${key}`);
          expect(result.matchedPx).toBe(-matched);
          expect(result.arbitraryClass).toBe(`-${prefix}-[-${px}px]`);
        });
      }
    });
  }
});

// ── Negative not allowed for non-margin ──

describe("Negative values rejected for non-margin properties", () => {
  const nonMargin: CSSProperty[] = [
    "padding", "padding-top", "gap", "width", "height",
    "border-radius", "font-size", "line-height",
  ];
  for (const prop of nonMargin) {
    it(`${prop} rejects -16`, () => {
      expect(convert(prop, -16)).toBeNull();
    });
  }
});

// ── Border radius ──

const RADIUS_EXPECTED: [number, string][] = [
  [0, "rounded-none"],
  [2, "rounded-sm"],
  [4, "rounded"],
  [6, "rounded-md"],
  [8, "rounded-lg"],
  [12, "rounded-xl"],
  [16, "rounded-2xl"],
  [24, "rounded-3xl"],
];

describe("Border-radius conversions", () => {
  for (const [px, expectedClass] of RADIUS_EXPECTED) {
    it(`${px}px → ${expectedClass}`, () => {
      const result = convert("border-radius", px)!;
      expect(result.closestClass).toBe(expectedClass);
      expect(result.arbitraryClass).toBe(`rounded-[${px}px]`);
    });
  }

  // Nearest-neighbor for non-exact values
  for (const px of TEST_VALUES) {
    it(`${px}px nearest neighbor`, () => {
      const result = convert("border-radius", px)!;
      const [key, matched] = findClosestKey(RADIUS_SCALE, px);
      const suffix = key === "" ? "" : `-${key}`;
      expect(result.closestClass).toBe(`rounded${suffix}`);
      expect(result.matchedPx).toBe(matched);
    });
  }
});

// ── Font size ──

const FONT_EXPECTED: [number, string][] = [
  [12, "text-xs"],
  [14, "text-sm"],
  [16, "text-base"],
  [18, "text-lg"],
  [20, "text-xl"],
  [24, "text-2xl"],
  [30, "text-3xl"],
  [36, "text-4xl"],
  [48, "text-5xl"],
  [60, "text-6xl"],
  [72, "text-7xl"],
  [96, "text-8xl"],
  [128, "text-9xl"],
];

describe("Font-size conversions", () => {
  for (const [px, expectedClass] of FONT_EXPECTED) {
    it(`${px}px → ${expectedClass}`, () => {
      const result = convert("font-size", px)!;
      expect(result.closestClass).toBe(expectedClass);
      expect(result.matchedPx).toBe(px);
      expect(result.arbitraryClass).toBe(`text-[${px}px]`);
    });
  }

  // Nearest-neighbor for all test values
  for (const px of TEST_VALUES) {
    it(`${px}px nearest neighbor`, () => {
      const result = convert("font-size", px)!;
      const [key, matched] = findClosestKey(FONT_SIZE_SCALE, px);
      expect(result.closestClass).toBe(`text-${key}`);
      expect(result.matchedPx).toBe(matched);
    });
  }
});

// ── Line height ──

describe("Line-height conversions", () => {
  // Numeric tokens
  for (const px of TEST_VALUES) {
    it(`${px}px numeric token`, () => {
      const result = convert("line-height", px)!;
      const [key, matched] = findClosestKey(LINE_HEIGHT_NUMERIC_SCALE, px);
      expect(result.closestClass).toBe(`leading-${key}`);
      expect(result.matchedPx).toBe(matched);
      expect(result.arbitraryClass).toBe(`leading-[${px}px]`);
    });
  }

  // Secondary multiplier tokens exist
  it("includes secondary multiplier token", () => {
    const result = convert("line-height", 24)!;
    expect(result.secondaryClass).toBeDefined();
    expect(result.secondaryUnit).toBe("×");
    expect(typeof result.secondaryValue).toBe("number");
  });

  // Multiplier values are unitless (not converted to px)
  const MULT_EXPECTED: [string, number][] = [
    ["leading-none", 1],
    ["leading-tight", 1.25],
    ["leading-snug", 1.375],
    ["leading-normal", 1.5],
    ["leading-relaxed", 1.625],
    ["leading-loose", 2],
  ];

  for (const [cls, val] of MULT_EXPECTED) {
    it(`multiplier ${cls} = ${val}`, () => {
      // Find a px value that maps to this multiplier (approx at 16px font)
      const approxPx = val * 16;
      const result = convert("line-height", approxPx)!;
      expect(result.secondaryClass).toBe(cls);
      expect(result.secondaryValue).toBe(val);
    });
  }
});

// ── Letter spacing ──

const TRACKING_EXPECTED: [string, number][] = [
  ["tracking-tighter", -0.05],
  ["tracking-tight", -0.025],
  ["tracking-normal", 0],
  ["tracking-wide", 0.025],
  ["tracking-wider", 0.05],
  ["tracking-widest", 0.1],
];

describe("Letter-spacing conversions", () => {
  // Named tokens use em
  for (const [expectedClass, emVal] of TRACKING_EXPECTED) {
    it(`${emVal}em → ${expectedClass}`, () => {
      const result = convert("letter-spacing", emVal)!;
      expect(result.closestClass).toBe(expectedClass);
      expect(result.matchedPx).toBe(emVal);
      expect(result.matchedUnit).toBe("em");
    });
  }

  // Nearest neighbor for all test values
  for (const px of TEST_VALUES) {
    it(`${px}px nearest neighbor`, () => {
      const result = convert("letter-spacing", px)!;
      const [key] = findClosestKey(LETTER_SPACING_SCALE, px);
      expect(result.closestClass).toBe(`tracking-${key}`);
      expect(result.matchedUnit).toBe("em");
    });
  }

  // Arbitrary fallback uses px
  it("arbitrary fallback uses px", () => {
    const result = convert("letter-spacing", 2)!;
    expect(result.arbitraryClass).toBe("tracking-[2px]");
  });
});
