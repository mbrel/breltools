import { useState, useCallback } from "react";
import { Copy, Check } from "@phosphor-icons/react";
import { LinkedinLogo } from "@phosphor-icons/react";
import { NavLink } from "@/components/NavLink";
import logoSvg from "@/assets/logo.svg";
import {
  type Mood,
  type ColorDirection,
  type Palette,
  generatePalette,
  getPaletteColors,
  checkAllContrast,
  MOODS,
  MOOD_RADIUS,
  COLOR_DIRECTIONS,
  DIRECTION_SWATCHES,
} from "@/lib/color-generator";

const ColorGenerator = () => {
  const [mood, setMood] = useState<Mood>("Calm");
  const [direction, setDirection] = useState<ColorDirection>("Blue");
  const [palette, setPalette] = useState<Palette>(() => generatePalette("Calm", "Blue"));
  const [activeMood, setActiveMood] = useState<Mood>("Calm");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleGenerate = useCallback(() => {
    setPalette(generatePalette(mood, direction));
    setActiveMood(mood);
  }, [mood, direction]);

  const handleCopy = useCallback((hex: string, idx: number) => {
    navigator.clipboard.writeText(hex);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 600);
  }, []);

  const passesAA = checkAllContrast(palette);
  const paletteColors = getPaletteColors(palette);
  const radius = MOOD_RADIUS[activeMood];
  const radiusPx = `${radius}px`;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#F7F7F5" }}>
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-24 py-16 sm:py-24">
          {/* Top menu */}
          <div className="flex justify-end pt-0 mb-12">
            <nav className="flex gap-4">
              <NavLink
                to="/"
                className="text-sm text-foreground/65 hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                PX → Tailwind
              </NavLink>
              <NavLink
                to="/color-generator"
                className="text-sm text-foreground/65 hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                Color Generator
              </NavLink>
            </nav>
          </div>

          {/* Hero */}
          <header className="mb-16 sm:mb-28">
            <h1 className="font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight text-foreground">
              Color
              <br />
              Generator
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              Pick a mood and a color direction. We'll suggest modern, accessible UI colors.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-16 sm:mb-24" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          {/* Two-column tool */}
          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-0">
            {/* Left column: controls */}
            <div className="md:w-1/2 space-y-12 md:pr-0 lg:pr-16">
              {/* Mood */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Mood</label>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      onClick={() => setMood(m)}
                      className={`px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                        mood === m
                          ? "bg-foreground text-background"
                          : "bg-transparent text-foreground/65 hover:text-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Direction */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Color Direction
                </label>
                <div className="flex flex-wrap gap-5">
                  {COLOR_DIRECTIONS.map((d) => (
                    <button
                      key={d}
                      onClick={() => setDirection(d)}
                      className="flex flex-col items-center gap-1.5 group"
                      title={d}
                    >
                      <div
                        className={`w-[44px] h-[44px] rounded-lg transition-all ${
                          direction === d
                            ? "ring-2 ring-foreground ring-offset-2 ring-offset-[#F7F7F5]"
                            : "hover:scale-105"
                        }`}
                        style={{ backgroundColor: DIRECTION_SWATCHES[d] }}
                      />
                      <span className={`text-[11px] transition-colors ${
                        direction === d ? "text-foreground font-medium" : "text-foreground/50"
                      }`}>
                        {d}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate */}
              <button
                onClick={handleGenerate}
                className="bg-foreground text-background px-6 py-2.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
              >
                Generate
              </button>
            </div>

            {/* Vertical divider */}
            <div className="hidden md:block" style={{ borderLeft: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

            {/* Right column: preview */}
            <div className="md:w-1/2 md:pl-0 lg:pl-16 mt-12 md:mt-0">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Preview</label>
                  {passesAA ? (
                    <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] bg-foreground text-background">
                      AA
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] text-foreground/50" style={{ border: "1px solid hsl(var(--foreground) / 0.1)" }}>
                      Not AA
                    </span>
                  )}
                </div>

                {/* Preview card */}
                <div
                  className="p-6 space-y-5"
                  style={{
                    fontFamily: "'Inter', sans-serif",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid hsl(var(--foreground) / 0.1)",
                    borderRadius: radiusPx,
                    "--cg-primary": palette.primary,
                    "--cg-primary-hover": palette.primaryHover,
                    "--cg-primary-pressed": palette.primaryPressed,
                    "--cg-secondary": palette.secondary,
                    "--cg-secondary-hover": palette.secondaryHover,
                    "--cg-tertiary": palette.tertiary,
                    "--cg-link": palette.link,
                    "--cg-link-hover": palette.linkHover,
                    "--cg-banner-bg": palette.bannerBg,
                    "--cg-banner-border": palette.bannerBorder,
                    "--cg-text-on-primary": palette.textOnPrimary,
                    "--cg-text-on-secondary": palette.textOnSecondary,
                    "--cg-text-on-banner": palette.textOnBanner,
                  } as React.CSSProperties}
                >
                  {/* Primary button */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Primary</span>
                    <button
                      className="block px-5 text-sm font-medium transition-colors"
                      style={{
                        backgroundColor: "var(--cg-primary)",
                        color: "var(--cg-text-on-primary)",
                        borderRadius: radiusPx,
                        height: "44px",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary-hover)")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary)")}
                      onMouseDown={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary-pressed)")}
                      onMouseUp={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary-hover)")}
                    >
                      Primary Button
                    </button>
                  </div>

                  {/* Secondary button */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Secondary</span>
                    <button
                      className="block px-5 text-sm font-medium transition-colors"
                      style={{
                        backgroundColor: "var(--cg-secondary)",
                        color: "var(--cg-text-on-secondary)",
                        borderRadius: radiusPx,
                        height: "44px",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-secondary-hover)")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-secondary)")}
                    >
                      Secondary Button
                    </button>
                  </div>

                  {/* Tertiary button */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Tertiary</span>
                    <button
                      className="block px-5 text-sm font-medium transition-colors bg-transparent"
                      style={{
                        color: "var(--cg-primary)",
                        borderRadius: radiusPx,
                        height: "44px",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-tertiary)")}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                      Tertiary Button
                    </button>
                  </div>

                  {/* Link */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Link</span>
                    <a
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="block text-sm underline underline-offset-2 transition-colors"
                      style={{ color: "var(--cg-link)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--cg-link-hover)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--cg-link)")}
                    >
                      Linked text example
                    </a>
                  </div>

                  {/* Banner */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Banner</span>
                    <div
                      className="px-4 py-3 space-y-1"
                      style={{
                        backgroundColor: "var(--cg-banner-bg)",
                        border: `1px solid var(--cg-banner-border)`,
                        borderRadius: radiusPx,
                      }}
                    >
                      <p className="text-sm font-medium" style={{ color: "var(--cg-text-on-banner)" }}>
                        Information banner
                      </p>
                      <p className="text-[13px]" style={{ color: "var(--cg-text-on-banner)", opacity: 0.75 }}>
                        A short description text goes here explaining something useful.
                      </p>
                      <button
                        className="mt-1 px-3 py-1 text-[12px] font-medium transition-colors"
                        style={{
                          backgroundColor: "var(--cg-primary)",
                          color: "var(--cg-text-on-primary)",
                          borderRadius: radiusPx,
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary-hover)")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--cg-primary)")}
                      >
                        Action
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Palette section */}
          <div className="mt-16 sm:mt-24">
            <div className="mb-8" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
            <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Palette</label>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {paletteColors.map((c, i) => (
                <div key={c.label} className="space-y-1.5">
                  <div
                    className="w-full"
                    style={{
                      height: "64px",
                      backgroundColor: c.hex,
                      border: "1px solid hsl(var(--foreground) / 0.1)",
                      borderRadius: radiusPx,
                    }}
                  />
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] text-foreground">{c.label}</p>
                      <p className="font-mono text-sm text-foreground/65">{c.hex}</p>
                    </div>
                    <button
                      onClick={() => handleCopy(c.hex, i)}
                      className="text-foreground/75 hover:text-foreground transition-colors p-1"
                      title="Copy"
                    >
                      {copiedIdx === i ? <Check size={16} /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer>
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-24">
          <div style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
          <div className="flex items-center justify-between py-16">
            <a href="https://martinaperez.com" target="_blank" rel="noopener noreferrer">
              <img src={logoSvg} alt="Martina Perez" className="h-3 hover:opacity-60 transition-opacity" />
            </a>
            <a
              href="https://www.linkedin.com/in/martinabrel/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-foreground/50 transition-colors"
            >
              <LinkedinLogo size={20} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ColorGenerator;
