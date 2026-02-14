

# OKLCH-Based Color Generation Engine

## Summary

Complete rewrite of the color generation system from HSL to OKLCH (perceptually uniform color space). Instead of generating individual tokens with mood-based S/L presets, the new system generates three structured scales (Accent, Accent Tint, Neutral-Tinted) and maps tokens by role. Mood becomes a chroma multiplier only, not a full override. Accessibility validation is expanded to cover all interactive states.

## What Changes

### 1. New color engine architecture

The current system picks a single HSL color and derives tokens with ad-hoc offsets. The new system:

- Generates a 10-step **Accent Scale** (50-900) with perceptually even lightness steps and a chroma arc that peaks in the mid-range
- Generates a 4-step **Accent Tint Scale** (50-300) for soft surfaces like banners and secondary buttons
- Generates a 6-token **Neutral-Tinted Scale** (paper, surface, textStrong, textMuted, onDark, onLight) harmonized with the selected hue
- Maps final tokens (Primary Button, Link, Banner, etc.) by picking from these scales

### 2. OKLCH color math

OKLCH provides perceptually uniform lightness, meaning a step from L=0.5 to L=0.4 looks the same magnitude regardless of hue. This fixes issues where e.g. yellow and purple at the same HSL lightness look wildly different.

The conversion pipeline: OKLCH to OKLab to XYZ to Linear RGB to sRGB to HEX. All math is implemented in pure TypeScript with no external dependencies.

### 3. Mood system simplified

Mood no longer sets absolute saturation and lightness. It only modifies chroma behavior:

| Mood | Accent Chroma Multiplier | Surface Chroma Cap |
|---|---|---|
| Serious | 0.8 | low |
| Calm | 0.9 | low-medium |
| Bold | 1.0 | medium |
| Playful | 1.1 | medium |

Border radius per mood is unchanged.

### 4. Token mapping from scales

Instead of computing each token with individual formulas:

- **Primary Button**: accent-700, with auto-selection of onDark/onLight for text
- **Primary Hover/Pressed**: one and two steps darker
- **Secondary**: accentTint-200, text = onLight validated
- **Tertiary**: transparent bg, border = accent-300, text = linkText
- **Link**: darkest accent step (starting 700) that passes 4.5:1 vs paper
- **Banner**: accentTint-50 bg, accentTint-200 border, textStrong/textMuted for content

### 5. Expanded AA validation

Validation now covers every interactive state:

- Primary: default, hover, pressed (3 checks)
- Secondary: default, hover, pressed (3 checks)
- Tertiary: text vs paper, text vs hover bg, text vs active bg (3 checks)
- Link: default and hover vs paper (2 checks)
- Banner: title vs bg, body vs bg, CTA text vs CTA bg (3 checks)

Total: 14 contrast pairs, all must pass 4.5:1 for the AA badge.

### 6. Preview updates

- Tertiary button gains a visible border (accent-300) and hover/active background states
- Banner uses textStrong for title and textMuted for body (instead of a single textOnBanner)
- All backgrounds reference the actual paper/surface tokens, not hardcoded #FFFFFF/#F7F7F5
- Secondary button gets a pressed state

### 7. Palette grid updates

The palette grid expands to show the generated scales and final tokens:

- Accent scale (10 swatches)
- Accent Tint scale (4 swatches)
- Neutral-Tinted tokens (6 swatches)
- Final mapped tokens section (same as today but referencing scale steps)

---

## Technical Details

### Files modified

**`src/lib/color-generator.ts`** -- full rewrite

Core additions:
- `oklchToHex(L, C, h)` -- OKLCH to sRGB HEX conversion pipeline (OKLab to XYZ to linear RGB to gamma-corrected sRGB, with gamut clamping)
- `hexToOklch(hex)` -- reverse conversion for contrast checking
- `generateAccentScale(hue, chromaMultiplier)` -- produces 10 steps with lightness from ~0.97 (step 50) down to ~0.30 (step 900), chroma peaking at steps 400-700
- `generateTintScale(hue, chromaCap)` -- produces 4 very-low-chroma, high-lightness steps
- `generateNeutralScale(hue)` -- produces paper, surface, textStrong, textMuted, onDark, onLight with very low chroma (~0.005-0.015) harmonized with hue
- `ensureContrast(fgHex, bgHex, scale, startStep, direction)` -- walks the scale to find a passing step
- `validateAllPairs(tokens)` -- checks all 14 pairs, returns per-pair results and overall pass/fail

Updated exports:
- `Palette` interface expands to include `accentScale`, `tintScale`, `neutralScale`, plus new tokens like `tertiaryBorder`, `tertiaryHoverBg`, `tertiaryActiveBg`, `secondaryPressed`, `bannerTitle`, `bannerBody`
- `generatePalette(mood, direction)` uses the new scale-based approach
- `getPaletteColors()` returns grouped sections
- `checkAllContrast()` uses the 14-pair validator

Removed:
- `MOOD_BASELINES` (replaced by chroma multipliers)
- `bestTextColor` (replaced by onDark/onLight selection from neutral scale)
- All HSL-based token derivation logic
- `ensureContrastOnWhite` (replaced by scale-walking contrast engine)

**`src/pages/ColorGenerator.tsx`** -- updated to match

Changes:
- Tertiary button preview: adds border style and hover/active background states
- Banner preview: uses separate title/body text tokens instead of single textOnBanner
- Secondary button: adds pressed state (onMouseDown/onMouseUp)
- Palette grid: renders scale sections (Accent, Tint, Neutral) with grouped headers before the final token assignments
- CSS variables updated to match new token names
- All hardcoded `#FFFFFF` references replaced with the `surface` neutral token
- Contrast checks reference `paper` token instead of assuming white

### OKLCH conversion math (no dependencies)

```text
OKLCH(L, C, h)
  --> OKLab(L, a = C*cos(h), b = C*sin(h))
  --> XYZ (via OKLab-to-LMS cube root matrix inversion)
  --> Linear RGB (via XYZ-to-sRGB matrix)
  --> sRGB (gamma: x <= 0.0031308 ? 12.92*x : 1.055*x^(1/2.4) - 0.055)
  --> Clamp [0,255]
  --> HEX
```

### Scale generation parameters

Accent scale lightness curve (OKLCH L values):

```text
Step:   50    100   200   300   400   500   600   700   800   900
L:     0.97  0.93  0.87  0.78  0.68  0.58  0.48  0.40  0.33  0.27
```

Accent scale chroma curve (base, before mood multiplier):

```text
Step:   50    100   200   300   400   500   600   700   800   900
C:     0.01  0.03  0.06  0.10  0.14  0.16  0.15  0.13  0.10  0.08
```

Tint scale:

```text
Step:   50    100   200   300
L:     0.97  0.95  0.92  0.88
C:     0.008 0.012 0.018 0.025   (capped by mood surfaceChromaCap)
```

### Determinism

Same mood + direction always produces the same palette. No randomness. All values are computed from fixed lookup tables and arithmetic.

