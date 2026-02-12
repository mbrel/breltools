// Tailwind default spacing scale: value in px
export const SPACING_SCALE: Record<string, number> = {
  '0': 0, 'px': 1, '0.5': 2, '1': 4, '1.5': 6, '2': 8, '2.5': 10,
  '3': 12, '3.5': 14, '4': 16, '5': 20, '6': 24, '7': 28, '8': 32,
  '9': 36, '10': 40, '11': 44, '12': 48, '14': 56, '16': 64,
  '20': 80, '24': 96, '28': 112, '32': 128, '36': 144, '40': 160,
  '44': 176, '48': 192, '52': 208, '56': 224, '60': 240, '64': 256,
  '72': 288, '80': 320, '96': 384,
};

export const RADIUS_SCALE: Record<string, number> = {
  'none': 0, 'sm': 2, '': 4, 'md': 6, 'lg': 8, 'xl': 12,
  '2xl': 16, '3xl': 24, 'full': 9999,
};

export const FONT_SIZE_SCALE: Record<string, number> = {
  'xs': 12, 'sm': 14, 'base': 16, 'lg': 18, 'xl': 20,
  '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60,
  '7xl': 72, '8xl': 96, '9xl': 128,
};

// Numeric spacing-based line-height tokens (1 unit = 0.25rem = 4px at 16px root)
export const LINE_HEIGHT_NUMERIC_SCALE: Record<string, number> = {
   '3': 12, '4': 16, '5': 20, '6': 24, '7': 28, '8': 32,
   '9': 36, '10': 40, '11': 44, '12': 48, '14': 56, '16': 64,
};

// Multiplier-based named line-height tokens (unitless, relative to font-size)
export const LINE_HEIGHT_MULTIPLIER_SCALE: Record<string, number> = {
   'none': 1,
   'tight': 1.25,
   'snug': 1.375,
   'normal': 1.5,
   'relaxed': 1.625,
   'loose': 2,
};

// letter-spacing tokens in em units (relative to font-size)
export const LETTER_SPACING_SCALE: Record<string, number> = {
   'tighter': -0.05,
   'tight': -0.025,
   'normal': 0,
   'wide': 0.025,
   'wider': 0.05,
   'widest': 0.1,
};

export type CSSProperty =
  | 'border-radius'
  | 'font-size' | 'gap'
  | 'height'
  | 'letter-spacing' | 'line-height'
  | 'margin' | 'margin-block' | 'margin-bottom' | 'margin-inline' | 'margin-left' | 'margin-right' | 'margin-top'
  | 'padding' | 'padding-block' | 'padding-bottom' | 'padding-inline' | 'padding-left' | 'padding-right' | 'padding-top'
  | 'width';

export const CSS_PROPERTIES: CSSProperty[] = [
  'border-radius',
  'font-size', 'gap',
  'height',
  'letter-spacing', 'line-height',
  'margin', 'margin-block', 'margin-bottom', 'margin-inline', 'margin-left', 'margin-right', 'margin-top',
  'padding', 'padding-block', 'padding-bottom', 'padding-inline', 'padding-left', 'padding-right', 'padding-top',
  'width',
];

export const PROPERTY_DESCRIPTIONS: Record<CSSProperty, string> = {
  'border-radius': 'Rounded corners',
  'font-size': 'Text size',
  'gap': 'Space between children',
  'height': 'Element height',
  'letter-spacing': 'Space between characters',
  'line-height': 'Space between lines',
  'margin': 'Space around all sides',
  'margin-block': 'Space above & below',
  'margin-bottom': 'Space below',
  'margin-inline': 'Space left & right',
  'margin-left': 'Space on left',
  'margin-right': 'Space on right',
  'margin-top': 'Space above',
  'padding': 'Space inside all sides',
  'padding-block': 'Space inside top & bottom',
  'padding-bottom': 'Space inside bottom',
  'padding-inline': 'Space inside left & right',
  'padding-left': 'Space inside left',
  'padding-right': 'Space inside right',
  'padding-top': 'Space inside top',
  'width': 'Element width',
};

const PREFIX_MAP: Record<CSSProperty, string> = {
  'padding': 'p', 'padding-top': 'pt', 'padding-right': 'pr',
  'padding-bottom': 'pb', 'padding-left': 'pl', 'padding-inline': 'px', 'padding-block': 'py',
  'margin': 'm', 'margin-top': 'mt', 'margin-right': 'mr',
  'margin-bottom': 'mb', 'margin-left': 'ml', 'margin-inline': 'mx', 'margin-block': 'my',
  'gap': 'gap', 'width': 'w', 'height': 'h',
  'border-radius': 'rounded', 'font-size': 'text', 'line-height': 'leading', 'letter-spacing': 'tracking',
};

const MARGIN_PROPERTIES = new Set<CSSProperty>([
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'margin-inline', 'margin-block',
]);

const NEGATIVE_ALLOWED = MARGIN_PROPERTIES;

export interface ConversionResult {
   closestClass: string;
   matchedPx: number;
   matchedUnit?: string; // 'px' (default) or 'em'
   arbitraryClass: string;
   secondaryClass?: string;
   secondaryValue?: number;
   secondaryUnit?: string;
}

function findClosest(scale: Record<string, number>, absPx: number): [string, number] {
  let bestKey = '0';
  let bestDiff = Infinity;
  for (const [key, val] of Object.entries(scale)) {
    const diff = Math.abs(val - absPx);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestKey = key;
    }
  }
  return [bestKey, scale[bestKey]];
}

export function supportsNegative(prop: CSSProperty): boolean {
  return NEGATIVE_ALLOWED.has(prop);
}

export function convert(prop: CSSProperty, px: number): ConversionResult | null {
  const prefix = PREFIX_MAP[prop];
  const isNeg = px < 0;
  const absPx = Math.abs(px);

  if (isNeg && !supportsNegative(prop)) return null;

  const negSign = isNeg ? '-' : '';
  const rawPxStr = isNeg ? `-${absPx}px` : `${absPx}px`;

  // Border radius
  if (prop === 'border-radius') {
    const [key, matched] = findClosest(RADIUS_SCALE, absPx);
    const suffix = key === '' ? '' : `-${key}`;
    return {
      closestClass: `rounded${suffix}`,
      matchedPx: matched,
      arbitraryClass: `rounded-[${rawPxStr}]`,
    };
  }

  // Font size
  if (prop === 'font-size') {
    const [key, matched] = findClosest(FONT_SIZE_SCALE, absPx);
    return {
      closestClass: `text-${key}`,
      matchedPx: matched,
      arbitraryClass: `text-[${rawPxStr}]`,
    };
  }

  // Line height
  if (prop === 'line-height') {
    const [numKey, numMatched] = findClosest(LINE_HEIGHT_NUMERIC_SCALE, absPx);
    const [multKey, multMatched] = findClosest(LINE_HEIGHT_MULTIPLIER_SCALE, 0); // just for secondary info
    // Find closest multiplier (we don't convert to px, just show closest named token)
    let bestMultKey = 'none';
    let bestMultVal = 1;
    let bestMultDiff = Infinity;
    for (const [k, v] of Object.entries(LINE_HEIGHT_MULTIPLIER_SCALE)) {
      // We can't truly compare since multipliers are font-size relative,
      // but we pick the closest by treating input as if font-size were 16px
      const approxPx = v * 16;
      const diff = Math.abs(approxPx - absPx);
      if (diff < bestMultDiff) {
        bestMultDiff = diff;
        bestMultKey = k;
        bestMultVal = v;
      }
    }
    return {
      closestClass: `leading-${numKey}`,
      matchedPx: numMatched,
      arbitraryClass: `leading-[${rawPxStr}]`,
      secondaryClass: `leading-${bestMultKey}`,
      secondaryValue: bestMultVal,
      secondaryUnit: '×',
    };
  }

   // Letter spacing (in em units)
   if (prop === 'letter-spacing') {
      const [key, matchedEm] = findClosest(LETTER_SPACING_SCALE, px); // use signed px for letter-spacing
      return {
         closestClass: `tracking-${key}`,
         matchedPx: matchedEm,
         matchedUnit: 'em',
         arbitraryClass: `tracking-[${rawPxStr}]`,
      };
   }

  // Spacing (padding, margin, gap, width, height)
  const [key, matched] = findClosest(SPACING_SCALE, absPx);
  const separator = key === 'px' || key === '0' || key === '0.5' || key === '1' || key === '1.5' || key === '2' || key === '2.5' || key === '3' || key === '3.5' ? '-' : '-';
  return {
    closestClass: `${negSign}${prefix}-${key}`,
    matchedPx: isNeg ? -matched : matched,
    arbitraryClass: `${negSign}${prefix}-[${rawPxStr}]`,
  };
}
