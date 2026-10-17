import type { Palette } from "@/lib/color-generator";

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const v = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, k) => k - m);
  return (x + 0.05) / (y + 0.05);
};

/** The footer's background (the actually darkest accent step) and its text colour. */
function footerTones(p: Palette) {
  const n = p.neutralScale;
  const byDark = [...p.accentScale].map((s) => s.hex).sort((a, b) => luminance(a) - luminance(b));
  const darkest = byDark[0] ?? p.primary;
  const text = contrast(n.onDark, darkest) >= contrast(n.textStrong, darkest) ? n.onDark : n.textStrong;
  return { byDark, darkest, text };
}

/**
 * Every text-on-background pair this mockup paints that the generator's own
 * validateAllPairs doesn't cover (buttons, links and banner are covered
 * there). The AA badge only shows when these pass too, so it never vouches
 * for a preview that has unreadable text.
 */
export function mockupContrastPairs(p: Palette): { label: string; ratio: number; passes: boolean }[] {
  const n = p.neutralScale;
  const f = footerTones(p);
  const pairs: [string, string, string][] = [
    ["Nav brand", n.textStrong, n.surface],
    ["Nav links", n.textMuted, n.surface],
    ["Nav link (Docs)", p.link, n.surface],
    ["Hero title", n.textStrong, n.paper],
    ["Hero text", n.textMuted, n.paper],
    ["Card titles", n.textStrong, n.surface],
    ["Footer", f.text, f.darkest],
  ];
  return pairs.map(([label, fg, bg]) => {
    const ratio = contrast(fg, bg);
    return { label, ratio, passes: ratio >= 4.5 };
  });
}

/** Miniature landing page rendered live with the generated palette. */
export function WebsitePreview({ palette: p, radiusPx }: { palette: Palette; radiusPx: string }) {
  const n = p.neutralScale;
  const tint = (i: number) => p.tintScale[Math.min(i, p.tintScale.length - 1)]?.hex ?? p.secondary;
  // The mockup used to assume the accent scale runs light -> dark by position.
  // With a custom colour in "No mood" it can run dark -> light, or stay light
  // throughout (e.g. #FFE1E1), which put near-white text on a near-white
  // footer. Pick tones by their actual luminance instead, without touching
  // the generator itself.
  const { byDark, darkest, text: footerText } = footerTones(p);
  // byDark[k] stands where step (9 - k) would in a light -> dark scale.
  const accentByRank = (step: number) => byDark[Math.min(Math.max(byDark.length - 1 - step, 0), byDark.length - 1)] ?? p.primary;
  return (
    <div
      className="overflow-hidden"
      style={{
        fontFamily: "'Inter', sans-serif",
        backgroundColor: n.paper,
        borderRadius: radiusPx,
      }}
    >
      {/* Nav */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3" style={{ backgroundColor: n.surface, borderBottom: `1px solid ${p.bannerBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5" style={{ backgroundColor: p.primary, borderRadius: radiusPx === "0px" ? 0 : 6 }} />
          <span className="text-[13px] font-semibold" style={{ color: n.textStrong }}>Brand</span>
        </div>
        <div className="hidden sm:flex gap-4 text-[12px]" style={{ color: n.textMuted }}>
          <span>Product</span><span>Pricing</span><span style={{ color: p.link }}>Docs</span>
        </div>
        <button className="px-3 py-1 text-[12px] font-medium" style={{ backgroundColor: p.primary, color: p.textOnPrimary, borderRadius: radiusPx }}>
          Sign up
        </button>
      </div>

      {/* Hero */}
      <div className="px-4 sm:px-10 py-8 sm:py-14 space-y-3 sm:space-y-4 max-w-2xl">
        <span className="inline-block px-2 py-0.5 text-[11px] font-medium" style={{ backgroundColor: p.bannerBg, color: p.bannerTitle, border: `1px solid ${p.bannerBorder}`, borderRadius: radiusPx }}>
          New release
        </span>
        <h3 className="text-xl sm:text-4xl font-bold leading-tight" style={{ color: n.textStrong }}>
          Build faster with a palette that fits.
        </h3>
        <p className="text-[13px]" style={{ color: n.textMuted }}>
          Every colour here comes from your generated system, checked for accessibility.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button className="px-4 h-9 text-[13px] font-medium" style={{ backgroundColor: p.primary, color: p.textOnPrimary, borderRadius: radiusPx }}>
            Get started
          </button>
          <button className="px-4 h-9 text-[13px] font-medium" style={{ backgroundColor: p.secondary, color: p.textOnSecondary, borderRadius: radiusPx }}>
            Learn more
          </button>
        </div>
      </div>

      {/* Feature cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 px-4 sm:px-10 pb-6 sm:pb-10">
        {["Fast", "Accessible", "Flexible"].map((t, i) => (
          <div key={t} className="p-3 space-y-2" style={{ backgroundColor: n.surface, border: `1px solid ${p.bannerBorder}`, borderRadius: radiusPx }}>
            <div className="w-6 h-6" style={{ backgroundColor: tint(2 + i), borderRadius: radiusPx }} />
            <p className="text-[12px] font-semibold" style={{ color: n.textStrong }}>{t}</p>
            <div className="h-1.5 w-full" style={{ backgroundColor: tint(1), borderRadius: 999 }}>
              <div className="h-full" style={{ width: `${50 + i * 20}%`, backgroundColor: accentByRank(4 + i), borderRadius: 999 }} />
            </div>
          </div>
        ))}
      </div>

      {/* Footer strip */}
      <div className="px-4 sm:px-10 py-3 text-[11px] flex justify-between" style={{ backgroundColor: darkest, color: footerText }}>
        <span>© Brand</span>
        <span className="underline">Contact</span>
      </div>
    </div>
  );
}
