

## Center the PropertyPicker Overlay

Change the PropertyPicker overlay from being anchored below the trigger to being **centered in the viewport** (both vertically and horizontally), like a true modal dialog.

### Changes in `src/components/PropertyPicker.tsx`

1. **Remove the anchor-positioning logic** -- delete the `overlayStyle` state and the `useEffect` that calculates position from `triggerRef.current.getBoundingClientRect()`.

2. **Replace the overlay positioning** with fixed centering using the classic `top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2` pattern:

```tsx
<div
  ref={panelRef}
  className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-popover rounded-[2px] shadow-sm animate-in fade-in-0 zoom-in-95"
  style={{
    border: '1px solid hsl(var(--foreground) / 0.1)',
    maxHeight: 'min(40vh, 400px)',
    display: 'flex',
    flexDirection: 'column',
  }}
  onKeyDown={handleKeyDown}
>
```

3. **Keep the backdrop** as-is (full-screen click-to-close layer).

4. **Remove `overlayStyle` spread** from the panel's `style` prop since positioning is now handled by CSS classes.

### File modified

| File | Change |
|------|--------|
| `src/components/PropertyPicker.tsx` | Remove anchor positioning, center overlay with fixed + translate, set `max-w-md` (448px) width |

