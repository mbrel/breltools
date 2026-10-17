import type { Palette } from "@/lib/color-generator";

/** Miniature landing page rendered live with the generated palette. */
export function WebsitePreview({ palette: p, radiusPx }: { palette: Palette; radiusPx: string }) {
  const n = p.neutralScale;
  const accent = (i: number) => p.accentScale[Math.min(i, p.accentScale.length - 1)]?.hex ?? p.primary;
  const tint = (i: number) => p.tintScale[Math.min(i, p.tintScale.length - 1)]?.hex ?? p.secondary;
  return (
    <div
      className="overflow-hidden"
      style={{
        fontFamily: "'Inter', sans-serif",
        backgroundColor: n.paper,
        border: "1px solid hsl(var(--foreground) / 0.25)",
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
              <div className="h-full" style={{ width: `${50 + i * 20}%`, backgroundColor: accent(4 + i), borderRadius: 999 }} />
            </div>
          </div>
        ))}
      </div>

      {/* Footer strip */}
      <div className="px-4 sm:px-10 py-3 text-[11px] flex justify-between" style={{ backgroundColor: accent(p.accentScale.length - 1), color: n.onDark }}>
        <span>© Brand</span>
        <span className="underline">Contact</span>
      </div>
    </div>
  );
}
