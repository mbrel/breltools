import { useState, useCallback } from 'react';
import { CSS_PROPERTIES, CSSProperty, convert, supportsNegative } from '@/lib/converter';
import { ResultPanel } from '@/components/ResultPanel';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-5 py-12 sm:py-20">
        <h1 className="mb-10 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Convert px to Tailwind classes
        </h1>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Left: Inputs */}
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="css-property" className="text-sm font-medium text-foreground">
                CSS property
              </Label>
              <Select value={property} onValueChange={(v) => setProperty(v as CSSProperty)}>
                <SelectTrigger id="css-property" className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CSS_PROPERTIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="px-value" className="text-sm font-medium text-foreground">
                Value (px)
              </Label>
              <Input
                id="px-value"
                type="text"
                inputMode="decimal"
                value={rawValue}
                onChange={handleValueChange}
                placeholder="e.g. 16"
                className="bg-card font-mono"
                autoComplete="off"
              />
            </div>

            {isNegativeError && (
              <p className="text-sm text-destructive">
                This property doesn't support negative values.
              </p>
            )}
          </div>

          {/* Right: Results */}
          <ResultPanel result={result} />
        </div>
      </div>
    </main>
  );
};

export default Index;
