import { useState, useCallback } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ConversionResult } from '@/lib/converter';

interface ResultPanelProps {
  result: ConversionResult | null;
}

export function ResultPanel({ result }: ResultPanelProps) {
  const [copied, setCopied] = useState(false);

  const codeString = result ? `className="${result.closestClass}"` : '';

  const handleCopy = useCallback(() => {
    if (!codeString) return;
    navigator.clipboard.writeText(codeString).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 600);
    });
  }, [codeString]);

  if (!result) {
    return (
      <div className="flex items-start pt-2">
        <p className="text-sm text-foreground/65">Enter a value to see results.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main result */}
      <div>
        <span className="font-display text-4xl text-foreground">
          {result.closestClass}
        </span>
        <p className="mt-1 text-sm text-foreground/65">
          = {result.matchedPx}{result.matchedUnit || 'px'}
        </p>
      </div>

      {/* Secondary (multiplier for line-height) */}
      {result.secondaryClass && (
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Multiplier token</p>
          <span className="font-mono text-sm text-foreground">
            {result.secondaryClass}
          </span>
          <p className="mt-0.5 text-sm text-foreground/65">
            = {result.secondaryValue}{result.secondaryUnit}
          </p>
        </div>
      )}

      {/* Exact / arbitrary */}
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Exact</p>
        <span className="font-mono text-sm text-foreground">
          {result.arbitraryClass}
        </span>
      </div>

      {/* Code block */}
      <div>
        <div className="pt-6" style={{ borderTop: '0.5px solid hsl(var(--foreground) / 0.1)' }}>
          <div className="flex items-center justify-between">
            <code className="font-mono text-lg text-foreground">{codeString}</code>
            <button
              onClick={handleCopy}
              className="text-foreground/75 hover:text-foreground transition-colors ml-4 flex-shrink-0"
              title={copied ? 'Copied' : 'Copy'}
              aria-label={copied ? 'Copied' : 'Copy'}
            >
              {copied ? (
                <Check className="h-[18px] w-[18px]" />
              ) : (
                <Copy className="h-[18px] w-[18px]" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
