

## Bug Fix: Mismatched Braces in `buildCustomPalette`

### Problem
The preview cannot build because of a **brace nesting error** in `src/lib/color-generator.ts` around lines 678-703 inside the `buildCustomPalette` function.

The `for` loop (line 686) is missing its proper closing brace -- the `}` on line 698 is at the wrong indentation level, causing the `else` block (line 678) to close prematurely. This results in a syntax/parse error during the Vite build.

### Fix
Re-indent lines 698-703 so that:

1. The `for` loop body closes at the correct nesting level (inside the `else` block)
2. The `else` block closes after the assignment statements (`primaryBg`, `textOnPrimary`, `primaryIdx`)
3. The outer `if (mood === "None")` block closes properly before the `} else {` on line 704

### Corrected structure (lines 686-704)

```text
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
      }                          // closes for loop

      primaryBg = bestBg;
      textOnPrimary = bestFg;
      primaryIdx = bestIdx;
    }                            // closes else block
  } else {                       // Custom + Mood branch
```

### Files to change
- `src/lib/color-generator.ts` -- fix indentation of the closing brace on line 698 and ensure all braces align correctly through line 704.

