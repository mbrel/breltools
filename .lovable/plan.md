

## Style Contract Document

Create a single file `docs/style-contract.md` that codifies every visual pattern currently in use across the project. Nothing is invented -- every value below is extracted from the existing codebase.

### File to create

**`docs/style-contract.md`** with the following content:

---

# Style Contract

Reference of every UI pattern currently used in the Brel Tools project.
Extracted from the codebase -- nothing invented.

---

## 1. Typography

| Role | Font family | Class | Weights loaded |
|---|---|---|---|
| Display / headings | Playfair Display | `font-display` | 400, 500, 600, 700 (+ italic 400) |
| Body / UI | Space Grotesk | `font-sans` (default) | 300, 400, 500, 600 |
| Code / mono | Space Mono | `font-mono` | 400, 700 |

### Scale in use

| Context | Classes |
|---|---|
| Page title (h1) | `font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight` |
| Conversion result | `font-display text-4xl text-foreground` |
| Large input | `text-4xl font-sans` |
| Body / description | `text-base text-foreground/65` |
| Labels | `text-sm font-medium uppercase tracking-widest text-foreground/65` |
| Code strings | `font-mono text-lg` (inline code), `font-mono text-sm` (secondary values) |
| Error text | `text-sm text-destructive` |
| Empty state | `text-lg text-foreground/65` |
| Picker items | `text-base` (name), `text-sm text-foreground/65` (description) |
| Group headings (picker) | `text-[13px] font-medium uppercase tracking-widest text-foreground/65` |

---

## 2. Colors (HSL custom properties)

### Light mode

| Token | HSL | Approximate hex | Usage |
|---|---|---|---|
| `--background` | `0 0% 96.5%` | #F6F6F6 | Page background |
| `--foreground` | `0 1% 12%` | #1E1D1D | Primary text |
| `--primary` | `0 1% 12%` | #1E1D1D | Buttons, ring |
| `--primary-foreground` | `0 0% 96.5%` | #F6F6F6 | Text on primary |
| `--secondary` | `0 0% 93%` | #EDEDED | Secondary surfaces |
| `--border` / `--input` | `0 0% 80%` | #CCCCCC | Component borders |
| `--destructive` | `0 72% 51%` | ~#DE2020 | Error states |
| `--popover` | `0 0% 100%` | #FFFFFF | Picker panel bg |

### Opacity scale (foreground)

| Value | Usage |
|---|---|
| `foreground/65` | Muted text, labels, descriptions |
| `foreground/75` | Icon buttons (copy) |
| `foreground/50` | Hover state for icon links |
| `foreground/30` | Placeholder text |
| `foreground` at `0.1` opacity (inline) | Borders, dividers |
| `foreground` at `0.4` opacity (inline) | Input focus border |
| `foreground` at `0.05` opacity (inline) | Hover/highlight bg in picker |

---

## 3. Layout and Spacing

### Container

```
max-w-[1200px] mx-auto
px-6          (mobile)
md:px-12      (tablet 768px+)
lg:px-32      (desktop 1024px+)
```

### Section vertical rhythm

| Element | Classes |
|---|---|
| Main content padding | `py-16 sm:py-24` |
| Hero bottom margin | `mb-16 sm:mb-28` |
| Section divider margin | `mb-16 sm:mb-24` |
| Footer padding | `py-16` |
| Field group spacing | `space-y-9` |
| Label-to-input gap | `space-y-2` |
| Result stack gap | `space-y-6` |

### Two-column layout

```
flex flex-col md:flex-row
md:gap-12 lg:gap-0           -- gap on tablet, padding on desktop
Left:  md:w-1/2 md:pr-0 lg:pr-16
Right: md:w-1/2 md:pl-0 lg:pl-16
```

---

## 4. Borders and Dividers

All structural lines use inline styles, not Tailwind border classes:

```
0.5px solid hsl(var(--foreground) / 0.1)
```

Applied via `style={{ borderTop: "..." }}` or `style={{ borderLeft: "..." }}`.

Component-level borders (input, picker trigger):

```
1px solid hsl(var(--foreground) / 0.1)     -- default
1px solid hsl(var(--foreground) / 0.4)     -- focus
```

### Border radius

| Context | Value |
|---|---|
| Structural elements, inputs, picker | `rounded-none` or `rounded-[2px]` |
| Shadcn components (unused on page) | `rounded-md` / `rounded-lg` via `--radius: 0.5rem` |
| Category chips in picker | `rounded-[2px]` |

### Shadows

No shadows on structural UI. The picker panel uses `shadow-sm` (the only instance).

---

## 5. Component Patterns

### Input (PX value)

```html
<input
  class="block w-40 bg-transparent rounded-none px-4 py-3 text-4xl font-sans
         text-foreground placeholder:text-foreground/30 outline-none transition-colors"
  style="border: 1px solid hsl(var(--foreground) / 0.1)"
/>
```

Focus/blur managed via inline `style.borderColor` toggling between `0.1` and `0.4` opacity.

### PropertyPicker trigger (custom select)

```html
<button
  class="flex h-auto w-64 items-center justify-between bg-transparent rounded-[2px]
         px-4 py-3 text-base text-foreground outline-none transition-colors"
  style="border: 1px solid hsl(var(--foreground) / 0.1)"
/>
```

### PropertyPicker panel (modal)

```html
<div
  class="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
         w-[calc(100%-2rem)] max-w-lg bg-popover rounded-[2px] shadow-sm
         animate-modal-fade-in"
  style="border: 1px solid hsl(var(--foreground) / 0.1); height: 65vh"
/>
```

### Category chips (picker)

```
Active:   bg-foreground text-background
Inactive: bg-transparent text-foreground/65 hover:text-foreground
All:      px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors
```

### Picker item row

```
Base:      px-2 py-1.5 text-base rounded-[2px] transition-colors
Hover/HL:  bg-[hsl(var(--foreground)/0.05)]
Selected:  font-medium (no bg change)
```

### Copy button (icon action)

```
text-foreground/75 hover:text-foreground transition-colors
```

### Footer link (icon)

```
text-foreground hover:text-foreground/50 transition-colors
```

### Footer link (logo image)

```
h-3 hover:opacity-60 transition-opacity
```

### Shadcn components available but not used on the main page

Button, Card, Badge, Toast, Input, Dialog -- all installed with default shadcn/ui config.
They follow `--radius: 0.5rem`, standard `bg-primary`/`bg-secondary` tokens.
Not customized beyond the color theme in `index.css`.

---

## 6. Interaction Rules

| Pattern | Implementation |
|---|---|
| Text color hover | `hover:text-foreground/50` or `hover:text-foreground` with `transition-colors` |
| Opacity hover | `hover:opacity-60 transition-opacity` |
| Border focus | Inline style swap from `0.1` to `0.4` opacity on focus/blur |
| Surface hover | `bg-[hsl(var(--foreground)/0.05)]` (picker items only) |
| Chip toggle | Swap `bg-foreground text-background` vs `bg-transparent text-foreground/65` |
| Modal entrance | `animate-modal-fade-in` (opacity 0 to 1, 0.2s ease-out) |
| Backdrop | `fixed inset-0 z-40` (transparent, click-to-close) |
| Keyboard nav | Enter to advance fields, Arrow keys in picker, Escape to close |

---

## 7. Icons

Library: `@phosphor-icons/react` (not Lucide on the page itself).

| Icon | Component | Size |
|---|---|---|
| Caret down | `CaretDown` | 14 |
| Search | `MagnifyingGlass` | 14 |
| Copy | `Copy` | 18 |
| Copied check | `Check` | 18 |
| LinkedIn | `LinkedinLogo` | 20 |

---

## 8. Fonts Loading

Loaded via Google Fonts in `index.html`:

```
Playfair Display: ital 0..1, wght 400..700
Space Grotesk: wght 300..600
Space Mono: wght 400, 700
```

---

## Rules Summary

- No cards, no shadows (except picker `shadow-sm`), no gradients.
- All dividers are `0.5px` hairlines at 10% foreground opacity, set via inline styles.
- Component borders are `1px` at 10% opacity, increasing to 40% on focus.
- Border radius is `rounded-none` or `rounded-[2px]` -- never rounded corners on structural UI.
- Labels are always `text-sm font-medium uppercase tracking-widest text-foreground/65`.
- Transitions are `transition-colors` or `transition-opacity` -- no transforms, no scale, no bounce.
