import { useState, useCallback } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import type { ConversionResult } from "@/lib/converter";

interface ResultPanelProps {
  result: ConversionResult | null;
}

export function ResultPanel({ result }: ResultPanelProps) {
  const posthog = usePostHog();
  const [copied, setCopied] = useState(false);

  const codeString = result ? `className="${result.closestClass}"` : "";

  const handleCopy = useCallback(() => {
    if (!codeString) return;
    navigator.clipboard.writeText(codeString).then(() => {
      setCopied(true);
      posthog?.capture("px_to_tailwind_class_copied", { class: result?.closestClass });
      setTimeout(() => setCopied(false), 600);
    });
  }, [codeString, posthog, result]);

  if (!result) {
    return (
      <div className="space-y-6 px-6 py-6 rounded-[2px]" style={{ backgroundColor: "hsl(40 20% 97%)" }}>
        <p className="text-xs font-medium uppercase tracking-widest text-foreground/50">Sample preview · 48px padding</p>
        <div className="opacity-80 space-y-6" aria-hidden="true">
          <div>
            <span className="font-display text-4xl text-foreground">p-12</span>
            <p className="mt-1 text-sm text-foreground/65">= 48px</p>
          </div>
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Exact</p>
            <span className="font-mono text-sm text-foreground">p-[48px]</span>
          </div>
          <div className="pt-6" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }}>
            <code className="font-mono text-lg text-foreground">className="p-12"</code>
          </div>
        </div>
        <p className="text-xs text-foreground/35 pt-2">Enter a value on the left to convert yours.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main result */}
      <div>
        <span className="font-display text-4xl text-foreground">{result.closestClass}</span>
        <p className="mt-1 text-sm text-foreground/65">
          = {result.matchedPx}
          {result.matchedUnit || "px"}
        </p>
      </div>

      {/* Secondary (multiplier for line-height) */}
      {result.secondaryClass && (
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Multiplier token</p>
          <span className="font-mono text-sm text-foreground">{result.secondaryClass}</span>
          <p className="mt-0.5 text-sm text-foreground/65">
            = {result.secondaryValue}
            {result.secondaryUnit}
          </p>
        </div>
      )}

      {/* Exact / arbitrary */}
      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Exact</p>
        <span className="font-mono text-sm text-foreground">{result.arbitraryClass}</span>
      </div>

      {/* Code block */}
      <div>
        <div className="pt-6" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }}>
          <div className="flex items-center justify-start">
            <code className="font-mono text-lg text-foreground">{codeString}</code>
            <button
              onClick={handleCopy}
              className="text-foreground/75 hover:text-foreground transition-colors ml-4 flex-shrink-0"
              title={copied ? "Copied" : "Copy"}
              aria-label={copied ? "Copied" : "Copy"}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
