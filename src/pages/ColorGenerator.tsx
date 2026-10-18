import { useState, useCallback, useEffect } from "react";
import { Copy, Check, Export } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import { HSVColorPicker } from "@/components/HSVColorPicker";
import { ExportPaletteModal } from "@/components/ExportPaletteModal";
import { WebsitePreview, mockupContrastPairs } from "@/components/WebsitePreview";
import { NavLink } from "@/components/NavLink";
import { PortfolioLogo } from "@/components/PortfolioLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { DesignNote } from "@/components/DesignNote";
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
                  boxShadow: "inset 0 0 0 1px hsl(var(--foreground) / 0.08)",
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
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const obs = new IntersectionObserver(([e]) => setFooterVisible(e.isIntersecting), { threshold: 0.2 });
    obs.observe(footer);
    return () => obs.disconnect();
  }, []);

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

  // AA only when the generator's token pairs AND everything the interface
  // preview paints pass 4.5:1 (see mockupContrastPairs).
  const passesAA = checkAllContrast(palette) && mockupContrastPairs(palette).every((r) => r.passes);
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
    <div className="min-h-screen flex flex-col bg-background">
      {/* Fixed neutral page (2026-10-17): only the interface preview, the
          components and the swatches take the palette. A page that changed
          tone too repeated the preview at a worse scale, made palettes harder
          to compare and shifted the tool's own text with every colour. */}
      <main className="flex-1 pb-40 lg:pb-20">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-16 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex flex-col items-center gap-5 pt-0 mb-12 sm:flex-row sm:justify-between sm:gap-4">
            <PortfolioLogo />
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:gap-4">
              <NavLink
                to="/"
                className="text-sm text-foreground/65 font-medium hover:text-foreground transition-colors"
                activeClassName="text-foreground"
              >
                Colour Generator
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
              Colour
              <br />
              Generator
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              Pick a mood and a colour to generate an accessible UI palette. Preview it live on real interface components and export your tokens.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-10 sm:mb-16" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          {/* Desktop: controls in a sticky column beside the result, so they
              never cover it (2026-10-17; the floating dock hid the preview and
              didn't fit 5 moods + 11 colours on one line). Below lg the dock
              at the bottom stays. */}
          <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
          <aside className="hidden lg:block">
            <div className="sticky top-8 flex flex-col gap-8">
              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-medium uppercase tracking-widest text-foreground/65">Mood</span>
                {/* Selected mood: an ink outline, like the selected colour's ring.
                    A solid ink fill is kept for actions (Export palette). */}
                <div className="flex flex-col items-start gap-1">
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
                      aria-pressed={mood === m}
                      className={`w-full text-left px-2 py-1 text-sm font-medium rounded-[2px] transition-colors ${
                        mood === m ? "bg-transparent text-foreground ring-[1.5px] ring-inset ring-foreground" : "bg-transparent text-foreground/65 hover:text-foreground hover:bg-foreground/[0.04]"
                      }`}
                    >
                      {MOOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <span className="text-[11px] font-medium uppercase tracking-widest text-foreground/65">Colour</span>
                <div className="grid grid-cols-6 gap-2 w-fit">
                  {COLOR_DIRECTIONS.map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDirection(d);
                        setPalette(generatePalette(mood, d));
                        setActiveMood(mood);
                        posthog?.capture("palette_generated", { mood, direction: d });
                      }}
                      title={d}
                      aria-label={d}
                      aria-pressed={direction === d}
                      className={`w-7 h-7 rounded-[2px] transition-opacity ${
                        direction === d ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : "hover:opacity-80"
                      }`}
                      style={{ backgroundColor: DIRECTION_SWATCHES[d] }}
                    />
                  ))}
                  <button
                    onClick={() => setDirection("Custom")}
                    title="Custom"
                    aria-label="Custom"
                    aria-pressed={direction === "Custom"}
                    className={`w-7 h-7 rounded-[2px] transition-opacity ${
                      direction === "Custom" ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : "hover:opacity-80"
                    }`}
                    style={{
                      background: isCustom && customValid
                        ? customHex
                        : "conic-gradient(from 0deg, #FF4D4F, #FFB84D, #4DFF88, #4DE4FF, #4D79FF, #C24DFF, #FF4D4F)",
                    }}
                  />
                </div>
                {isCustom && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setPickerOpen(true)}
                      className="w-8 h-8 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: customValid ? customHex : "#3366FF", border: "1px solid hsl(var(--foreground) / 0.15)" }}
                      title="Open color picker"
                      aria-label="Open color picker"
                    />
                    <input
                      type="text"
                      value={customHexInput}
                      onChange={(e) => handleHexInputChange(e.target.value)}
                      placeholder="#3366FF"
                      maxLength={7}
                      aria-label="Custom colour hex"
                      aria-invalid={!customValid && customHexInput.length > 1}
                      className="block w-24 bg-transparent px-2 py-1.5 font-mono text-sm text-foreground placeholder:text-foreground/30 rounded-[2px] focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
                      style={{ border: `1px solid ${!customValid && customHexInput.length > 1 ? "hsl(var(--destructive))" : "hsl(var(--foreground) / 0.15)"}` }}
                    />
                  </div>
                )}
                {isCustom && (
                  <button
                    onClick={handleGenerate}
                    className="w-fit bg-foreground text-background px-4 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
                  >
                    Generate
                  </button>
                )}
              </div>
              <div style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
              <button
                onClick={() => { setExportOpen(true); posthog?.capture("palette_export_opened"); }}
                className="w-fit flex items-center gap-1.5 bg-foreground text-background px-3 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
              >
                <Export size={16} /> Export palette
              </button>
            </div>
          </aside>

          <div className="min-w-0">
          {/* Canvas: interface preview + tokens */}
          <div className="space-y-12">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Interface preview</label>
                {passesAA ? (
                  <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] bg-foreground text-background">AA</span>
                ) : (
                  <span className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-[2px] text-foreground/60 bg-[hsl(var(--foreground)/0.07)]">Not AA</span>
                )}
                {showAdjustmentNote && (
                  <span className="basis-full sm:basis-auto text-[11px] text-foreground/65 italic">{palette.adjustmentNote}</span>
                )}
              </div>
              <WebsitePreview palette={palette} radiusPx={radiusPx} />
            </div>
            <div className="space-y-4">
              <label className="block text-sm font-medium uppercase tracking-widest text-foreground/65">Components</label>
              <PreviewCard palette={palette} radiusPx={radiusPx} />
            </div>
          </div>

          {/* HSV color picker overlay */}
          {pickerOpen && <div className="fixed inset-0 z-[60] bg-foreground/20 animate-modal-fade-in" onClick={() => setPickerOpen(false)} />}
          {pickerOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center pointer-events-none">
              <div
                className="pointer-events-auto w-full max-w-[420px] mx-4 p-5 elevation-dock"
                style={{
                  backgroundColor: "hsl(var(--popover))",
                  borderRadius: "2px",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <HSVColorPicker value={customValid ? customHex : "#3366FF"} onChange={handleColorPickerChange} />
              </div>
            </div>
          )}

          {/* Docked control bar */}
          <div
            className={`lg:hidden fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] transition-opacity duration-300 ${
              pickerOpen || exportOpen || footerVisible ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
            aria-hidden={pickerOpen || exportOpen || footerVisible}
          >
            <div
              className="bg-popover/95 backdrop-blur-md elevation-dock rounded-[2px] px-4 py-3 flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-center gap-3 lg:gap-x-6"
            >
              {/* Intent */}
              <div className="flex items-center gap-3 lg:shrink-0">
                <span className="w-16 lg:w-auto shrink-0 text-[11px] font-medium uppercase tracking-widest text-foreground/65">Mood</span>
                {/* pl-1 matches the swatch row's px-1, so the first mood and the first hue line up */}
                <div className="flex flex-wrap gap-1 pl-1 lg:pl-0">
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
                      className={`shrink-0 whitespace-nowrap px-2 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                        mood === m ? "bg-transparent text-foreground ring-[1.5px] ring-inset ring-foreground" : "bg-transparent text-foreground/65 hover:text-foreground"
                      }`}
                    >
                      {MOOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider between Mood and Colour, only when they sit side by side */}
              <div aria-hidden="true" className="hidden lg:block h-5 w-px shrink-0 bg-foreground/15" />

              {/* Hue */}
              <div className="flex min-w-0 items-center gap-3 overflow-x-auto py-1">
                <span className="w-16 lg:w-auto shrink-0 text-[11px] font-medium uppercase tracking-widest text-foreground/65">Colour</span>
                <div className="flex gap-2 px-1">
                  {COLOR_DIRECTIONS.map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDirection(d);
                        setPalette(generatePalette(mood, d));
                        setActiveMood(mood);
                        posthog?.capture("palette_generated", { mood, direction: d });
                      }}
                      title={d}
                      aria-label={d}
                      className={`shrink-0 w-6 h-6 rounded-[2px] transition-opacity ${
                        direction === d ? "ring-2 ring-foreground ring-offset-2 ring-offset-popover" : "hover:opacity-80"
                      }`}
                      style={{ backgroundColor: DIRECTION_SWATCHES[d] }}
                    />
                  ))}
                  <button
                    onClick={() => setDirection("Custom")}
                    title="Custom"
                    aria-label="Custom"
                    className={`shrink-0 w-6 h-6 rounded-[2px] transition-opacity ${
                      direction === "Custom" ? "ring-2 ring-foreground ring-offset-2 ring-offset-popover" : "hover:opacity-80"
                    }`}
                    style={{
                      background: isCustom && customValid
                        ? customHex
                        : "conic-gradient(from 0deg, #FF4D4F, #FFB84D, #4DFF88, #4DE4FF, #4D79FF, #C24DFF, #FF4D4F)",
                    }}
                  />
                </div>
              </div>

              {/* Custom controls */}
              {isCustom && (
                <>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPickerOpen(true)}
                      className="w-8 h-8 shrink-0 rounded-[2px]"
                      style={{
                        backgroundColor: customValid ? customHex : "#3366FF",
                        border: "1px solid hsl(var(--foreground) / 0.15)",
                      }}
                      title="Open color picker"
                      aria-label="Open color picker"
                    />
                    <input
                      type="text"
                      value={customHexInput}
                      onChange={(e) => handleHexInputChange(e.target.value)}
                      placeholder="#3366FF"
                      maxLength={7}
                      aria-invalid={!customValid && customHexInput.length > 1}
                      onFocus={(e) => {
                        e.target.style.borderColor = "hsl(var(--foreground))";
                        e.target.style.outline = "2px solid hsl(var(--foreground) / 0.2)";
                        e.target.style.outlineOffset = "2px";
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor =
                          !customValid && customHexInput.length > 1
                            ? "hsl(var(--destructive))"
                            : "hsl(var(--foreground) / 0.15)";
                        e.target.style.outline = "none";
                      }}
                      className="block w-24 bg-transparent px-2 py-1.5 font-mono text-sm text-foreground placeholder:text-foreground/30 outline-none rounded-[2px] transition-colors"
                      style={{
                        border: `1px solid ${
                          !customValid && customHexInput.length > 1 ? "hsl(var(--destructive))" : "hsl(var(--foreground) / 0.15)"
                        }`,
                      }}
                    />
                    <button
                      onClick={handleGenerate}
                      className="bg-foreground text-background px-4 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
                    >
                      Generate
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Palette section */}
          <div className="mt-16 sm:mt-24">
            <div className="mb-8" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Palette</label>
              <button
                onClick={() => { setExportOpen(true); posthog?.capture("palette_export_opened"); }}
                className="lg:hidden flex items-center gap-1.5 bg-foreground text-background px-3 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity"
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
          </div>{/* end result column */}
          </div>{/* end controls + result */}
          <DesignNote>
            <p>I built it in OKLCH, a colour space where equal steps look equal to the eye, so a blue and a yellow at the same step feel equally light. Text on every colour reaches at least 4.5:1, the WCAG AA level, so the palette is readable before you even check it. When it feels right, take it with you as CSS variables, a Tailwind config or JSON.</p>
          </DesignNote>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default ColorGenerator;
