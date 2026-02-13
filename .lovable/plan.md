
# Replace Lucide Icons with Phosphor Icons

## Overview
Three application files currently import icons from `lucide-react`. This plan replaces them with their Phosphor equivalents using the `@phosphor-icons/react` package. Internal shadcn/ui components (dialog, sheet, select, etc.) will remain unchanged as they are library internals not visible in the core tool UI.

## Changes

### 1. Install `@phosphor-icons/react`
Add the Phosphor Icons React package as a dependency.

### 2. Update `src/components/PropertyPicker.tsx`
- Replace `ChevronDown` and `Search` from `lucide-react` with `CaretDown` and `MagnifyingGlass` from `@phosphor-icons/react`.

### 3. Update `src/components/ResultPanel.tsx`
- Replace `Check` and `Copy` from `lucide-react` with `Check` and `Copy` from `@phosphor-icons/react`.
- Phosphor icons use `size` prop instead of `className` for sizing.

### 4. Update `src/pages/Index.tsx`
- The LinkedIn icon is already an inline SVG sourced from Phosphor -- replace it with the official `LinkedinLogo` component from `@phosphor-icons/react` for consistency.

## Technical Notes
- Phosphor uses `size` and `weight` props (e.g., `weight="bold"`) instead of Lucide's `strokeWidth` and className-based sizing.
- All icons will use `weight="regular"` (default) to match the clean editorial style.
- The shadcn/ui primitives (accordion, calendar, select, etc.) will keep their Lucide imports since they are not part of the visible tool interface and swapping them risks breaking component internals.
