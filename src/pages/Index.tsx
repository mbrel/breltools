import { useState, useCallback, useRef, useEffect } from "react";
import { usePostHog } from "posthog-js/react";
import { CSSProperty, convert, supportsNegative } from "@/lib/converter";
import { ResultPanel } from "@/components/ResultPanel";
import { PropertyPicker } from "@/components/PropertyPicker";
import { NavLink } from "@/components/NavLink";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolAbout } from "@/components/ToolAbout";
import { PortfolioLogo } from "@/components/PortfolioLogo";

const Index = () => {
  const posthog = usePostHog();
  const [property, setProperty] = useState<CSSProperty>("padding");
  const [rawValue, setRawValue] = useState("");
  const pickerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Same as the other tools: the first field is ready to type in the moment
  // the page opens, so nobody has to find and click the box first.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const pxValue = rawValue === "" || rawValue === "-" ? null : parseFloat(rawValue);
  const isValid = pxValue !== null && !isNaN(pxValue);
  const isNegativeError = isValid && pxValue < 0 && !supportsNegative(property);

  const result = isValid && !isNegativeError ? convert(property, pxValue) : null;

  // There's no submit button here — the tool is fully reactive, so "used it"
  // means "typed a value and got a result," not a click. Debounced so
  // rapid keystrokes while typing a number don't each fire their own event.
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      posthog?.capture("px_to_tailwind_converted", { property, px_value: pxValue });
    }, 600);
    return () => clearTimeout(timer);
  }, [result, property, pxValue, posthog]);

  const handleValueChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === "" || v === "-" || /^-?\d*\.?\d*$/.test(v)) {
      setRawValue(v);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-32 py-8 sm:py-12">
          {/* Top menu */}
          <div className="flex flex-col items-center gap-5 pt-0 mb-12 sm:flex-row sm:justify-between sm:gap-4">
            <PortfolioLogo />
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 sm:gap-4">
              <NavLink
                to="/"
                end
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
              Convert px
              <br />
              to Tailwind
            </h1>
            <p className="mt-4 text-base text-foreground/65">A converter for designers working close with code.</p>
          </header>

          {/* Divider */}
          <div className="mb-10 sm:mb-16" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

          {/* Two-column tool */}
          <div className="flex flex-col md:flex-row md:gap-12 lg:gap-0">
            {/* Left column: inputs — 58% */}
            <div className="md:w-1/2 space-y-9 md:pr-0 lg:pr-16">
              <div className="space-y-2 w-fit">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">PX Value</label>
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="decimal"
                  value={rawValue}
                  onChange={handleValueChange}
                  placeholder="e.g. 48"
                  autoComplete="off"
                  className="block w-40 bg-transparent rounded-none px-4 py-3 text-4xl font-sans text-foreground placeholder:text-foreground/30 outline-none transition-colors"
                  style={{ border: "1px solid hsl(var(--foreground) / 0.25)" }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      pickerRef.current?.click();
                    }
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = "hsl(var(--foreground))";
                    e.target.style.outline = "2px solid hsl(var(--foreground) / 0.2)";
                    e.target.style.outlineOffset = "2px";
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = "hsl(var(--foreground) / 0.25)";
                    e.target.style.outline = "none";
                  }}
                />
              </div>

              <div className="space-y-2 w-fit">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">Property</label>
                <PropertyPicker ref={pickerRef} value={property} onValueChange={(v) => setProperty(v)} />
              </div>

              {isNegativeError && (
                <p className="text-sm text-destructive">This property doesn't support negative values.</p>
              )}
            </div>

            {/* Vertical divider */}
            <div className="hidden md:block" style={{ borderLeft: "0.5px solid hsl(var(--foreground) / 0.1)" }} />

            {/* Right column: results — 42% */}
            <div className="md:w-1/2 md:pl-0 lg:pl-16 mt-12 md:mt-0">
              <ResultPanel result={result} />
            </div>
          </div>
          <ToolAbout title="How the converter works">
            <p>Type a pixel value and pick the CSS property: padding, margin, gap, width, height, font size, line height, letter spacing or border radius. The converter returns the closest class from Tailwind's default scale, where one spacing unit is 0.25rem, or 4px with a 16px root.</p>
            <p>When the value isn't on the scale, you also get the exact arbitrary class, like p-[18px], so you can choose between staying on the system and matching the design to the pixel.</p>
          </ToolAbout>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Index;
