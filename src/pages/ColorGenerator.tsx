import { useState, useCallback } from "react";
import { Copy, Check, Export } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import { HSVColorPicker } from "@/components/HSVColorPicker";
import { ExportPaletteModal } from "@/components/ExportPaletteModal";
import { WebsitePreview } from "@/components/WebsitePreview";
import { NavLink } from "@/components/NavLink";
import { PortfolioLogo } from "@/components/PortfolioLogo";
import { SiteFooter } from "@/components/SiteFooter";
import {
  type Mood,
  type ColorDirection,
  type Palette,
  type PaletteColor,
  generatePalette,
  getPaletteColors,
  checkAllContrast,
  MOODS,
  MOOD_RADIUS,
  COLOR_DIRECTIONS,
  DIRECTION_SWATCHES,
} from "@/lib/color-generator";

const MOOD_LABELS: Record<Mood, string> = {
  Calm: "Soft",
  Bold: "Bold",
  Playful: "Bright",
  Serious: "Grounded",
  None: "No mood",
};

// ─── HEX validation ───

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

function isValidHex(value: string): boolean {
  return HEX_REGEX.test(value);
}

// ─── Sub-components ───

function PaletteSection({
  title,
  colors,
  radiusPx,
  copiedIdx,
  offset,
  onCopy,
}: {
  title: string;
  colors: PaletteColor[];
  radiusPx: string;
  copiedIdx: number | null;
  offset: number;
  onCopy: (hex: string, idx: number) => void;
}) {
  return (
    <div className="space-y-3">
      <span className="text-[13px] font-medium uppercase tracking-widest text-foreground/65">
        {title}
      </span>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {colors.map((c, i) => {
          const globalIdx = offset + i;
          return (
            <div key={c.label} className="space-y-1">
              <div
                className="w-full"
                style={{
                  height: "48px",
                  backgroundColor: c.hex,
                  border: "1px solid hsl(var(--foreground) / 0.1)",
                  borderRadius: radiusPx,
                }}
              />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[12px] text-foreground">{c.label}</p>
                  <p className="font-mono text-[11px] text-foreground/65">{c.hex}</p>
                </div>
                <button
                  onClick={() => onCopy(c.hex, globalIdx)}
                  className="text-foreground/75 hover:text-foreground transition-colors p-0.5"
                  title="Copy"
                >
                  {copiedIdx === globalIdx ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PreviewCard({
  palette,
  radiusPx,
}: {
  palette: Palette;
  radiusPx: string;
}) {
  return (
    <div
      className="p-6 space-y-5"
      style={{
        fontFamily: "'Inter', sans-serif",
        backgroundColor: palette.neutralScale.surface,
        border: "1px solid hsl(var(--foreground) / 0.1)",
        borderRadius: radiusPx,
      }}
    >
      {/* Primary button */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Primary</span>
        <button
          className="block px-5 text-sm font-medium transition-colors tracking-[0.02em]"
          style={{
            backgroundColor: palette.primary,
            color: palette.textOnPrimary,
            borderRadius: radiusPx,
            height: "44px",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = palette.primaryHover;
            e.currentTarget.style.color = palette.textOnPrimaryHover;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = palette.primary;
            e.currentTarget.style.color = palette.textOnPrimary;
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.backgroundColor = palette.primaryPressed;
            e.currentTarget.style.color = palette.textOnPrimaryPressed;
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.backgroundColor = palette.primaryHover;
            e.currentTarget.style.color = palette.textOnPrimaryHover;
          }}
        >
          Primary Button
        </button>
      </div>

      {/* Secondary button */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Secondary</span>
        <button
          className="block px-5 text-sm font-medium transition-colors tracking-[0.02em]"
          style={{
            backgroundColor: palette.secondary,
            color: palette.textOnSecondary,
            borderRadius: radiusPx,
            height: "44px",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = palette.secondaryHover;
            e.currentTarget.style.color = palette.textOnSecondaryHover;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = palette.secondary;
            e.currentTarget.style.color = palette.textOnSecondary;
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.backgroundColor = palette.secondaryPressed;
            e.currentTarget.style.color = palette.textOnSecondaryPressed;
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.backgroundColor = palette.secondaryHover;
            e.currentTarget.style.color = palette.textOnSecondaryHover;
          }}
        >
          Secondary Button
        </button>
      </div>

      {/* Tertiary button */}
      <div className="space-y-1.5">
        <span className="text-[11px] text-foreground/50 uppercase tracking-widest">Tertiary</span>
        <button
          className="block px-5 text-sm font-medium transition-colors bg-transparent tracking-[0.02em]"
          style={{
            color: palette.tertiary,
            border: `1px solid ${palette.tertiaryBorder}`,
            borderRadius: radiusPx,
            height: "44px",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = palette.tertiaryHoverBg;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.backgroundColor = palette.tertiaryActiveBg;
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.backgroundColor = palette.tertiaryHoverBg;
          }}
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
          style={{ color: palette.link }}
          onMouseEnter={(e) => (e.currentTarget.style.color = palette.linkHover)}
          onMouseLeave={(e) => (e.currentTarget.style.color = palette.link)}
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
            backgroundColor: palette.bannerBg,
            border: `1px solid ${palette.bannerBorder}`,
            borderRadius: radiusPx,
          }}
        >
          <p className="text-sm font-medium" style={{ color: palette.bannerTitle }}>
            Information banner
          </p>
          <p className="text-[13px] pb-3" style={{ color: palette.bannerBody }}>
            A short description text goes here explaining something useful.
          </p>
          <button
            className="mt-1 px-3 py-1 text-[12px] font-medium transition-colors"
            style={{
              backgroundColor: palette.primary,
              color: palette.textOnPrimary,
              borderRadius: radiusPx,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = palette.primaryHover)}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = palette.primary)}
          >
            Action
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ───

const ColorGenerator = () => {
  const posthog = usePostHog();
  const [mood, setMood] = useState<Mood>("Calm");
  const [direction, setDirection] = useState<ColorDirection>("Blue");
  const [customHex, setCustomHex] = useState("#3366FF");
  const [customHexInput, setCustomHexInput] = useState("#3366FF");
  const [palette, setPalette] = useState<Palette>(() => generatePalette("Calm", "Blue"));
  const [activeMood, setActiveMood] = useState<Mood>("Calm");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const isCustom = direction === "Custom";
  const isNone = mood === "None";
  const customValid = isValidHex(customHex);

  const handleGenerate = useCallback(() => {
    const hex = isCustom && customValid ? customHex : undefined;
    setPalette(generatePalette(mood, direction, hex));
    setActiveMood(mood);
    posthog?.capture("palette_generated", { mood, direction });
  }, [mood, direction, customHex, isCustom, customValid, posthog]);

  const handleCopy = useCallback((hex: string, idx: number) => {
    navigator.clipboard.writeText(hex);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 600);
    posthog?.capture("palette_color_copied");
  }, [posthog]);

  const handleHexInputChange = (value: string) => {
    // Allow typing with or without #
    let v = value.trim();
    if (v && !v.startsWith("#")) v = "#" + v;
    setCustomHexInput(v);
    if (isValidHex(v)) {
      setCustomHex(v.toUpperCase());
    }
  };

  const handleColorPickerChange = (value: string) => {
    const upper = value.toUpperCase();
    setCustomHex(upper);
    setCustomHexInput(upper);
  };

  const passesAA = checkAllContrast(palette);
  const paletteColors = getPaletteColors(palette);
  const radius = MOOD_RADIUS[activeMood];
  const radiusPx = `${radius}px`;

  // Group palette colors by group
  const groups: { title: string; colors: PaletteColor[]; offset: number }[] = [];
  let offset = 0;
  const groupOrder = ["Tokens", "Accent Scale", "Tint Scale", "Neutral"];
  for (const groupName of groupOrder) {
    const items = paletteColors.filter((c) => c.group === groupName);
    if (items.length > 0) {
      groups.push({ title: groupName, colors: items, offset });
      offset += items.length;
    }
  }

  // Accessibility feedback for Custom + None
  const showAdjustmentNote = isCustom && isNone && palette.adjustmentNote;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: palette.neutralScale.paper }}>
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex flex-col items-center gap-5 pt-0 mb-12 sm:flex-row sm:justify-between sm:gap-4">
            <PortfolioLogo />
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:gap-4">
              <NavLink
                to="/"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                Color Generator
              </NavLink>
              <NavLink
                to="/n8n-cost-estimator"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                n8n Cost Estimator
              </NavLink>
              <NavLink
                to="/px-to-tailwind"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                PX → Tailwind
              </NavLink>
            </nav>
          </div>

          {/* Hero */}
          <header className="mb-10 sm:mb-16">
            <h1 className="font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight text-foreground">
              Color
              <br />
              Generator
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              Generate mood-based UI color systems built for perception and accessibility.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-10 sm:mb-16" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          {/* Two-column tool */}
          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-0">
            {/* Left column: controls */}
            <div className="md:w-1/2 space-y-12 md:pr-0 lg:pr-16">
              {/* Mood */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Intent</label>
                <div className="flex flex-wrap gap-1.5">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setMood(m);
                        if (!isCustom) {
                          setPalette(generatePalette(m, direction));
                          setActiveMood(m);
                          posthog?.capture("palette_generated", { mood: m, direction });
                        }
                      }}
                      className={`px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                        mood === m
                          ? "bg-foreground text-background"
                          : "bg-transparent text-foreground/65 hover:text-foreground"
                      }`}
                    >
                      {MOOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Direction */}
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Hue Direction
                </label>
                <div className="flex flex-wrap gap-5">
                  {COLOR_DIRECTIONS.map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDirection(d);
                        setPalette(generatePalette(mood, d));
                        setActiveMood(mood);
                        posthog?.capture("palette_generated", { mood, direction: d });
                      }}
                      className="flex flex-col items-center gap-1.5 group"
                      title={d}
                    >
                      <div
                        className={`w-[44px] h-[44px] rounded-lg transition-all ${
                          direction === d
                            ? "ring-2 ring-foreground ring-offset-2"
                            : "hover:scale-105"
                        }`}
                        style={{
                          backgroundColor: DIRECTION_SWATCHES[d],
                        }}
                      />
                    </button>
                  ))}
                  {/* Custom swatch */}
                  <button
                    onClick={() => setDirection("Custom")}
                    className="flex flex-col items-center gap-1.5 group"
                    title="Custom"
                  >
                    <div
                      className={`w-[44px] h-[44px] rounded-lg transition-all ${
                        direction === "Custom"
                          ? "ring-2 ring-foreground ring-offset-2"
                          : "hover:scale-105"
                      }`}
                      style={{
                        background: isCustom && customValid
                          ? customHex
                          : "conic-gradient(from 0deg, #FF4D4F, #FFB84D, #4DFF88, #4DE4FF, #4D79FF, #C24DFF, #FF4D4F)"
                      }}
                    />
                  </button>
                </div>
              </div>

              {/* Custom color picker (only when Custom is selected) */}
              {isCustom && (
                <div className="space-y-2">
                  <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                    Custom Color
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setPickerOpen(true)}
                      className="w-[44px] h-[44px] cursor-pointer shrink-0"
                      style={{
                        backgroundColor: customValid ? customHex : "#3366FF",
                        border: "1px solid hsl(var(--foreground) / 0.1)",
                        borderRadius: "2px",
                      }}
                      title="Open color picker"
                    />
                    <div className="relative">
                      <input
                        type="text"
                        value={customHexInput}
                        onChange={(e) => handleHexInputChange(e.target.value)}
                        placeholder="#3366FF"
                        maxLength={7}
                        className="block w-32 bg-transparent px-3 py-2 font-mono text-sm text-foreground placeholder:text-foreground/30 outline-none transition-colors"
                        style={{
                          border: `1px solid hsl(var(--foreground) / ${
                            !customValid && customHexInput.length > 1 ? "0.4" : "0.1"
                          })`,
                          borderRadius: "2px",
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = "hsl(var(--foreground) / 0.4)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = `hsl(var(--foreground) / ${
                            !customValid && customHexInput.length > 1 ? "0.4" : "0.1"
                          })`;
                        }}
                      />
                      {!customValid && customHexInput.length > 1 && (
                        <p className="text-[11px] text-destructive mt-1">Invalid HEX format</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* HSV color picker overlay */}
              {pickerOpen && (
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setPickerOpen(false)}
                />
              )}
              {pickerOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
                  <div
                    className="pointer-events-auto w-full max-w-[420px] mx-4 p-5"
                    style={{
                      backgroundColor: "hsl(var(--popover))",
                      borderRadius: "12px",
                      boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
                      border: "1px solid hsl(var(--foreground) / 0.1)",
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <HSVColorPicker
                      value={customValid ? customHex : "#3366FF"}
                      onChange={handleColorPickerChange}
                    />
                  </div>
                </div>
              )}

              {/* Generate */}
              {isCustom && (
              <button
                onClick={handleGenerate}
                className="bg-foreground text-background px-6 py-2.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
              >
                Generate
              </button>
              )}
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
                  {showAdjustmentNote && (
                    <span className="text-[11px] text-foreground/65 italic">
                      {palette.adjustmentNote}
                    </span>
                  )}
                </div>
                <PreviewCard palette={palette} radiusPx={radiusPx} />
              </div>
            </div>
          </div>

          {/* Interface preview section */}
          <div className="mt-16 sm:mt-24">
            <div className="mb-8" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
            <label className="block mb-6 text-sm font-medium uppercase tracking-widest text-foreground/65">Interface preview</label>
            <WebsitePreview palette={palette} radiusPx={radiusPx} />
          </div>

          {/* Palette section */}
          <div className="mt-16 sm:mt-24">
            <div className="mb-8" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Palette</label>
              <button
                onClick={() => { setExportOpen(true); posthog?.capture("palette_export_opened"); }}
                className="flex items-center gap-1.5 bg-foreground text-background px-3 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
              >
                <Export size={16} /> Export palette
              </button>
            </div>
            {exportOpen && <ExportPaletteModal palette={palette} onClose={() => setExportOpen(false)} />}
            <div className="mt-6 space-y-10">
              {groups.map((g) => (
                <PaletteSection
                  key={g.title}
                  title={g.title}
                  colors={g.colors}
                  radiusPx={radiusPx}
                  copiedIdx={copiedIdx}
                  offset={g.offset}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default ColorGenerator;
