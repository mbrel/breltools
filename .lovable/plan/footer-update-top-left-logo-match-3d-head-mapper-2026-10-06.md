# Footer update + top-left logo: match 3D Head Mapper

## Problem
The Brel Tools footer currently groups the logo image and "An experiment by Martina Pérez" on the left (one link), with a LinkedIn icon on the right. There is no logo in the top menu. The user wants both to match the pattern used in 3D Head Mapper:

**Footer:**
- Signature logo on the **left**, linking to martinaperez.com
- "An experiment by **Martina Pérez**" on the **right**, where only the name is a link (underlined) to martinaperez.com/me
- No LinkedIn logo

**Header:**
- Signature logo at the **top left** of the top menu row (menu links stay right-aligned), linking to martinaperez.com — same as 3D Head Mapper's `PortfolioHeader`

## Reference (3D Head Mapper)
- `PortfolioHeader.tsx`: logo link top-left → `https://martinaperez.com/`, `hover:opacity-70 transition-opacity`
- `PortfolioFooter.tsx`: logo link left, right side is `An experiment by <a href=".../me">Martina Pérez</a>` with the name underlined and a `attribution_clicked` PostHog event

## Changes

**File: `src/components/SiteFooter.tsx`**
1. Remove the `LinkedinLogo` import and the LinkedIn anchor.
2. Left: logo image in a link to `https://martinaperez.com/` with the existing `hover:opacity-60 transition-opacity`; bump size from `h-3` to `h-4` to match the 3D Head Mapper visual weight.
3. Right: `<p className="text-sm text-foreground/65">` — plain text "An experiment by " + link on "Martina Pérez" → `https://martinaperez.com/me`, keeping the PostHog `attribution_clicked` capture, styled `font-semibold text-foreground underline underline-offset-2 decoration-current/30` with a hover color transition.
4. Keep the existing hairline divider and container/padding untouched.

**Files: `src/pages/Index.tsx`, `src/pages/ColorGenerator.tsx`, `src/pages/N8nCostEstimator.tsx`**
1. In the existing top menu row (`flex justify-end pt-0 mb-12`), change to `flex items-center justify-between` and add the signature logo (same `h-4` image, link to `https://martinaperez.com/`, `hover:opacity-60 transition-opacity`) on the left. Nav links stay right-aligned.
2. To avoid duplication, extract a small shared `PortfolioLogo` component (or add the logo inside a shared piece) so all three pages render it identically.

## Notes
- Purely presentational; no logic, routing, or generator behavior affected.
- PostHog attribution event is preserved on the footer name link.
