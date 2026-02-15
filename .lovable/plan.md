

## Bug Fix: ReferenceError crashing the Color Generator page

### Problem

The page crashes with `ReferenceError: Cannot access 'ke' before initialization`. This happens because `DIRECTION_SWATCHES` (line 648) is an immediately-invoked function expression (IIFE) that runs at module load time and references `COLOR_DIRECTIONS` (line 643). While both are declared with `const`, the bundler (Vite/Rollup) may reorder these declarations during minification, causing a temporal dead zone error.

### Fix

Convert `DIRECTION_SWATCHES` from an eagerly-evaluated IIFE to a lazily-computed value by moving `COLOR_DIRECTIONS` and `HUE_MAP` declarations before the IIFE, or more robustly, by pre-computing the swatch values inline without referencing `COLOR_DIRECTIONS`.

**Approach**: Move the `MOODS` and `COLOR_DIRECTIONS` export declarations from lines 641-646 to the top of the file (right after `HUE_MAP` around line 63), so they are guaranteed to be initialized before the IIFE at the bottom runs. This is the minimal change and keeps all behavior identical.

### Files to change

`src/lib/color-generator.ts` -- move lines 641-646 (`MOODS` and `COLOR_DIRECTIONS`) to right after the `HUE_MAP` declaration block (around line 63), before any code that could reference them.

