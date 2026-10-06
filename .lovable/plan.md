# Footer update: match 3D Head Mapper layout

## Problem
The Brel Tools footer currently shows the logo image and "An experiment by Martina Pérez" grouped on the left (one link), with a LinkedIn icon on the right. The user wants it to match the footer pattern used in 3D Head Mapper:

- Signature logo on the **left**, linking to martinaperez.com
- "An experiment by **Martina Pérez**" on the **right**, where only the name is a link (underlined) to martinaperez.com/me
- No LinkedIn logo

## Reference (3D Head Mapper `PortfolioFooter.tsx`)
```tsx
<a href="https://martinaperez.com/" className="... hover:opacity-70 transition-opacity">[logo]</a>
<p className="text-sm text-muted-foreground">
  An experiment by{" "}
  <a href="https://martinaperez.com/me" onClick={capture("attribution_clicked")}
     className="font-semibold underline underline-offset-2 hover:...">
    Martina Pérez
  </a>
</p>
```

## Changes

**File: `src/components/SiteFooter.tsx`** (only file changed)

1. Remove the `LinkedinLogo` import and the LinkedIn anchor.
2. Left side: keep the logo image wrapped in a link to `https://martinaperez.com/` with the existing `hover:opacity-60 transition-opacity` pattern; bump size from `h-3` to `h-4` so it reads at the same visual weight as the 3D Head Mapper signature (slightly larger than today).
3. Right side: a `<p>` with `text-sm text-foreground/65`:
   - plain text "An experiment by "
   - link on "Martina Pérez" → `https://martinaperez.com/me`, keeping the existing PostHog `attribution_clicked` capture, styled `font-semibold text-foreground underline underline-offset-2 decoration-current/30` with a `hover:` state consistent with the project's color-transition rules.
4. Keep the existing hairline divider and container/padding untouched.

## Notes
- Purely presentational; no logic, routing, or other pages affected.
- PostHog attribution event is preserved on the new name link.
