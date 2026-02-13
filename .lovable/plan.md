

## Add Enter Key to Move Focus from PX Input to Property Picker

### What changes
When the user presses Enter in the PX Value input field, focus will move to the Property Picker button, opening the dropdown for quick property selection.

### Technical Details

**File: `src/pages/Index.tsx`**

- Add a `useRef` for the PropertyPicker trigger button
- Add an `onKeyDown` handler to the PX input that, on Enter, calls `ref.current?.click()` or `ref.current?.focus()` on the PropertyPicker
- Pass the ref to `PropertyPicker` via a new `triggerRef` prop (or use `forwardRef`)

**File: `src/components/PropertyPicker.tsx`**

- Accept an optional forwarded ref (using `React.forwardRef`) so the parent can reference the trigger button
- Merge the existing internal `triggerRef` with the forwarded ref

### Summary of changes

| File | Change |
|------|--------|
| `src/pages/Index.tsx` | Add a ref, pass it to `PropertyPicker`, add `onKeyDown` on the input to focus the picker on Enter |
| `src/components/PropertyPicker.tsx` | Wrap component with `forwardRef` and merge the forwarded ref with the internal `triggerRef` |

