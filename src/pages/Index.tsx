import { useState, useCallback } from 'react';
import { CSSProperty, convert, supportsNegative } from '@/lib/converter';
import { ResultPanel } from '@/components/ResultPanel';
import { PropertyPicker } from '@/components/PropertyPicker';
import logoSvg from '@/assets/logo.svg';

const LinkedinIcon = ({ size = 20 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 256 256" fill="currentColor">
    <path d="M216,24H40A16,16,0,0,0,24,40V216a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V40A16,16,0,0,0,216,24ZM96,176a8,8,0,0,1-16,0V112a8,8,0,0,1,16,0ZM88,96a12,12,0,1,1,12-12A12,12,0,0,1,88,96Zm96,80a8,8,0,0,1-16,0V140a20,20,0,0,0-40,0v36a8,8,0,0,1-16,0V112a8,8,0,0,1,15.79-1.78A36,36,0,0,1,184,140Z" />
  </svg>
);

const Index = () => {
  const [property, setProperty] = useState<CSSProperty>('padding');
  const [rawValue, setRawValue] = useState('');

  const pxValue = rawValue === '' || rawValue === '-' ? null : parseFloat(rawValue);
  const isValid = pxValue !== null && !isNaN(pxValue);
  const isNegativeError = isValid && pxValue < 0 && !supportsNegative(property);

  const result = isValid && !isNegativeError ? convert(property, pxValue) : null;

  const handleValueChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v === '' || v === '-' || /^-?\d*\.?\d*$/.test(v)) {
      setRawValue(v);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-6 md:px-24 py-16 sm:py-24">
          {/* Hero */}
          <header className="mb-24 sm:mb-40">
            <h1 className="font-display text-5xl sm:text-[56px] font-semibold leading-[1.1] tracking-tight text-foreground">
              Convert px<br />to Tailwind
            </h1>
            <p className="mt-4 text-base text-foreground/65">
              A converter for designers working close with code.
            </p>
          </header>

          {/* Divider */}
          <div className="mb-16 sm:mb-24" style={{ borderTop: '0.5px solid hsl(var(--foreground) / 0.1)' }} />

          {/* Two-column tool */}
          <div className="flex flex-col md:flex-row md:gap-0">
            {/* Left column: inputs — 58% */}
            <div className="md:w-[58%] space-y-9 md:pr-24">
              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  PX Value
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={rawValue}
                  onChange={handleValueChange}
                  placeholder="e.g. 48"
                  autoComplete="off"
                  className="block w-full bg-transparent rounded-none px-4 py-3 text-4xl font-sans text-foreground placeholder:text-foreground/30 outline-none transition-colors"
                  style={{ border: '1px solid hsl(var(--foreground) / 0.1)' }}
                  onFocus={(e) => e.target.style.borderColor = 'hsl(var(--foreground) / 0.4)'}
                  onBlur={(e) => e.target.style.borderColor = 'hsl(var(--foreground) / 0.1)'}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium uppercase tracking-widest text-foreground/65">
                  Property
                </label>
                <PropertyPicker value={property} onValueChange={(v) => setProperty(v)} />
              </div>

              {isNegativeError && (
                <p className="text-sm text-destructive">
                  This property doesn't support negative values.
                </p>
              )}
            </div>

            {/* Vertical divider */}
            <div className="hidden md:block" style={{ borderLeft: '0.5px solid hsl(var(--foreground) / 0.1)' }} />

            {/* Right column: results — 42% */}
            <div className="md:w-[42%] md:pl-24 mt-12 md:mt-0">
              <ResultPanel result={result} />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer>
        <div className="mx-auto max-w-[1200px] px-6 md:px-24">
          <div style={{ borderTop: '0.5px solid hsl(var(--foreground) / 0.1)' }} />
          <div className="flex items-center justify-between py-8">
            <a href="https://martinaperez.com" target="_blank" rel="noopener noreferrer">
              <img src={logoSvg} alt="Martina Perez" className="h-3 hover:opacity-60 transition-opacity" />
            </a>
            <a
              href="https://www.linkedin.com/in/martinabrel/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground hover:text-foreground/50 transition-colors"
            >
              <LinkedinIcon size={20} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
