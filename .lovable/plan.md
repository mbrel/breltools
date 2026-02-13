

## Fix: Modal sliding in from bottom-right

### Problem
The `animate-in` class from `tailwindcss-animate` resets all transform properties (translate, scale, rotate) to `0` at the start of the animation. Since the modal is centered with `top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2`, the animation overrides these translations -- making the modal animate from the bottom-right corner (0,0 translate) to center (-50%,-50% translate).

### Solution
Remove `animate-in fade-in zoom-in-100 duration-200` entirely and use a custom CSS keyframe that only animates opacity -- leaving the centering transforms untouched.

### Technical Details

**1. Add a simple fade keyframe in `src/index.css`:**

```css
@keyframes modal-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-modal-fade-in {
  animation: modal-fade-in 0.2s ease-out;
}
```

**2. Update `src/components/PropertyPicker.tsx` (line 157):**

Replace:
```
zoom-in-100 animate-in fade-in duration-200
```
With:
```
animate-modal-fade-in
```

This ensures the modal fades in cleanly without any transform interference.

| File | Change |
|------|--------|
| `src/index.css` | Add `modal-fade-in` keyframe and utility class |
| `src/components/PropertyPicker.tsx` | Replace animation classes with `animate-modal-fade-in` |

