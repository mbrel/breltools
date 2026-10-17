import { useState, useCallback } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import type { ConversionResult } from "@/lib/converter";

interface ResultPanelProps {
  result: ConversionResult | null;
}

function CopyButton({ value, size = 18, onCopied }: { value: string; size?: number; onCopied?: () => void }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      onCopied?.();
      setTimeout(() => setCopied(false), 600);
    });
  };
  return (
    <button
      type="button"
      onClick={handle}
      className="text-foreground/75 hover:text-foreground transition-colors ml-3 flex-shrink-0"
      title={copied ? "Copied" : "Copy"}
      aria-label={copied ? `Copied ${value}` : `Copy ${value}`}
    >
      {copied ? <Check size={size} /> : <Copy size={size} />}
    </button>
  );
}

function ResultBody({
  closest,
  px,
  unit,
  arbitrary,
  secondary,
  onCopied,
}: {
  closest: string;
  px: string | number;
  unit: string;
  arbitrary: string;
  secondary?: { cls: string; value: string | number; unit: string } | null;
  onCopied?: (what: string) => void;
}) {
  const code = `className="${closest}"`;
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center">
          <span className="font-display text-4xl text-foreground">{closest}</span>
          <CopyButton value={closest} onCopied={() => onCopied?.("closest")} />
        </div>
        <p className="mt-1 text-sm text-foreground/65">= {px}{unit}</p>
      </div>

      {secondary && (
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Multiplier token</p>
          <div className="flex items-center">
            <span className="font-mono text-sm text-foreground">{secondary.cls}</span>
            <CopyButton value={secondary.cls} size={14} onCopied={() => onCopied?.("secondary")} />
          </div>
          <p className="mt-0.5 text-sm text-foreground/65">= {secondary.value}{secondary.unit}</p>
        </div>
      )}

      <div>
        <p className="text-sm font-medium uppercase tracking-widest text-foreground/65 mb-1">Exact</p>
        <div className="flex items-center">
          <span className="font-mono text-sm text-foreground">{arbitrary}</span>
          <CopyButton value={arbitrary} size={14} onCopied={() => onCopied?.("exact")} />
        </div>
      </div>

      <div className="pt-6" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }}>
        <div className="flex items-center">
          <code className="font-mono text-lg text-foreground">{code}</code>
          <CopyButton value={code} onCopied={() => onCopied?.("snippet")} />
        </div>
      </div>
    </div>
  );
}

export function ResultPanel({ result }: ResultPanelProps) {
  const posthog = usePostHog();
  const track = useCallback(
    (what: string) => posthog?.capture("px_to_tailwind_class_copied", { class: result?.closestClass, what }),
    [posthog, result],
  );

  if (!result) {
    return (
      <div className="space-y-6 px-6 py-6 rounded-[2px]" style={{ backgroundColor: "hsl(40 20% 97%)" }}>
        <p className="text-xs font-medium uppercase tracking-widest text-foreground/50">Sample preview · Padding</p>
        <ResultBody closest="p-12" px={48} unit="px" arbitrary="p-[48px]" />
        <p className="text-xs text-foreground/35 pt-2">Enter a value on the left to convert yours.</p>
      </div>
    );
  }

  return (
    <ResultBody
      closest={result.closestClass}
      px={result.matchedPx}
      unit={result.matchedUnit || "px"}
      arbitrary={result.arbitraryClass}
      secondary={
        result.secondaryClass
          ? { cls: result.secondaryClass, value: result.secondaryValue ?? "", unit: result.secondaryUnit ?? "" }
          : null
      }
      onCopied={track}
    />
  );
}
