

## Fix Tablet Layout: Responsive Spacing Between Breakpoints

### Problem
The two-column layout activates at the `md:` breakpoint (768px), but the padding values (`md:pr-40`, `md:pl-40`, `md:px-32`) total 320px+ of horizontal padding -- far too much for screens between 768px and 1024px. This causes the right column content to squeeze into a narrow strip.

### Solution
Use a simple `gap`-based layout instead of large per-column padding, and introduce `lg:` breakpoint overrides for larger screens.

### Technical Changes

**File: `src/pages/Index.tsx`**

| Line | Current | Updated |
|------|---------|---------|
| 29 | `px-6 md:px-32` | `px-6 md:px-12 lg:px-32` |
| 44 | `flex flex-col md:flex-row md:gap-0` | `flex flex-col md:flex-row md:gap-12 lg:gap-0` |
| 46 | `md:w-fit space-y-9 md:pr-40` | `md:w-1/2 space-y-9 md:pr-0 lg:pr-16` |
| 83 | `md:w-[42%] md:pl-40 mt-12 md:mt-0` | `md:w-1/2 md:pl-0 lg:pl-16 mt-12 md:mt-0` |
| 92 | `px-6 md:px-24` | `px-6 md:px-12 lg:px-24` |

### What this achieves

- **768px-1023px (tablet)**: Columns split 50/50 with a 48px gap between them, 48px side padding -- content has room to breathe
- **1024px+ (desktop)**: Columns split 50/50 with 64px padding on each side of the divider, 128px side padding -- the original generous editorial spacing
- The vertical divider stays between the columns at all sizes via the existing flex layout
- Footer padding scales to match

### Why this approach
- Uses Tailwind's built-in `lg:` breakpoint (1024px) to separate tablet from desktop sizing
- Replaces fragile per-side padding with a flex `gap` on tablet, which distributes space naturally
- Equal `w-1/2` columns prevent the lopsided width issue

