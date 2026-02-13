

## Overview

Two changes: (1) apply a consistent 2px border-radius to all bordered elements across the app, and (2) redesign the PropertyPicker dropdown as a refined overlay panel with custom scrollbar styling and updated hover states.

---

## 1. Global 2px Border-Radius

Add `rounded-[2px]` to every element that currently has a visible border:

**`src/pages/Index.tsx`**
- PX value input (line 55)
- Category pills with active state (handled in PropertyPicker)

**`src/components/PropertyPicker.tsx`**
- Trigger button (line 134, currently `rounded-none`)
- Dropdown overlay (line 147)

**`src/components/ResultPanel.tsx`**
- No bordered elements to update (uses `borderTop` dividers only)

---

## 2. PropertyPicker Overlay Redesign

**`src/components/PropertyPicker.tsx`**

### Structural changes:
- Change dropdown from `absolute` positioned to a **fixed overlay** with a backdrop, anchored below the trigger or centered on mobile
- Add a semi-transparent backdrop click-to-close layer
- Apply `rounded-[2px]` and border `1px solid hsl(var(--foreground) / 0.1)` (already present)

### Max height constraint:
- Change list container from `max-h-[260px]` to `max-h-[40vh]` with a cap at `400px` total overlay height

### Custom scrollbar:
- Add custom CSS in `src/index.css` for a minimal 1px hairline scrollbar:
  - Track: transparent
  - Thumb: `#1E1D1D` at 10% opacity
  - Only visible on hover (use `:hover` on the scroll container to reveal)
  - Width: 1px

### Hover state on items:
- Replace the current `bg-accent` highlight with `bg-[hsl(var(--foreground)/0.05)]` for a subtler 5% opacity fill
- Keep keyboard highlight behavior the same, using the same subtle fill

### Category pills:
- Add `rounded-[2px]` to each pill button

---

## 3. Custom Scrollbar CSS

**`src/index.css`** -- add a utility class for the minimal scrollbar:

```css
.scrollbar-editorial::-webkit-scrollbar {
  width: 1px;
}
.scrollbar-editorial::-webkit-scrollbar-track {
  background: transparent;
}
.scrollbar-editorial::-webkit-scrollbar-thumb {
  background: rgba(30, 29, 29, 0.1);
}
.scrollbar-editorial {
  scrollbar-width: thin;
  scrollbar-color: rgba(30, 29, 29, 0.1) transparent;
}
```

The scrollbar will be always-thin (1px) rather than show/hide on hover, since CSS-only hover-to-reveal scrollbars are unreliable cross-browser. The thin + low-opacity approach achieves the same minimal feel.

---

## Files to modify

| File | Change |
|------|--------|
| `src/index.css` | Add `.scrollbar-editorial` custom scrollbar styles |
| `src/components/PropertyPicker.tsx` | 2px radius on trigger/overlay/pills, max-h-[40vh]/max-400px, subtle hover bg, scrollbar class, overlay with backdrop |
| `src/pages/Index.tsx` | Add `rounded-[2px]` to PX value input |

