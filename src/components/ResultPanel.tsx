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
      setTimeout(() => setCopied(false), 1200);
    });
  }, [codeString]);

  return (
    <div className="space-y-1">
      <h2 className="text-sm font-medium text-foreground">Result</h2>

      {!result ?
      <div className="flex items-center justify-center rounded-xl border bg-card px-6 py-16">
          <p className="text-sm text-muted-foreground">Enter a value to see results.</p>
        </div> :

      <div className="space-y-4 rounded-xl border bg-card p-5">
           {/* Closest match */}
           <div>
             <span className="font-mono text-lg font-semibold text-foreground">
               {result.closestClass}
             </span>
             <p className="mt-0.5 text-sm text-muted-foreground">
               = {result.matchedPx}{result.matchedUnit || 'px'}
             </p>
           </div>

          {/* Secondary (multiplier for line-height) */}
          {result.secondaryClass && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Multiplier token</p>
              <span className="font-mono text-sm text-foreground">
                {result.secondaryClass}
              </span>
              <p className="mt-0.5 text-sm text-muted-foreground">
                = {result.secondaryValue}{result.secondaryUnit}
              </p>
            </div>
          )}

          {/* Arbitrary */}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">EXACT</p>
            <span className="font-mono text-sm text-foreground">
              {result.arbitraryClass}
            </span>
          </div>

          {/* Code block */}
          <div className="relative rounded-lg border border-code-border bg-code-bg p-4">
            <pre className="overflow-x-auto text-sm">
              <code className="font-mono text-foreground">{codeString}</code>
            </pre>
            <button
            onClick={handleCopy}
            className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title={copied ? 'Copied' : 'Copy'}
            aria-label={copied ? 'Copied' : 'Copy'}>

              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span className="text-xs font-medium">Copied</span>
                </>
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      }
    </div>);

}