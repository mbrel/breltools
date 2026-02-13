
## Changes to PropertyPicker Modal

### 1. Increase modal height
Replace the current `maxHeight: 'min(40vh, 400px)'` with a standard shadcn-style modal size. The shadcn Dialog uses `max-w-lg` and no strict height cap, relying on viewport margins. We will use `max-h-[85vh]` (standard modal convention) so more items are visible at a glance, and bump width to `max-w-lg` (512px) to match shadcn defaults.

### 2. Fix animation to fade-in only
The current class `animate-in fade-in-0 zoom-in-95` includes a zoom/scale effect that causes the "right-to-left" appearance. Replace with just `animate-in fade-in-0` for a clean fade.

### File: `src/components/PropertyPicker.tsx`

**Line 145** -- update the panel className and style:

- Change `animate-in fade-in-0 zoom-in-95` to `animate-in fade-in-0`
- Change `max-w-md` to `max-w-lg`
- Change `maxHeight: 'min(40vh, 400px)'` to `maxHeight: '85vh'`
