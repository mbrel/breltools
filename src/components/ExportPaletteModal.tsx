import { useState } from "react";
import { Copy, Check, X, DownloadSimple } from "@phosphor-icons/react";
import type { Palette } from "@/lib/color-generator";
import { exportPalette, type ExportFormat } from "@/lib/palette-export";

const TABS: { id: ExportFormat; label: string; file: string; mime: string }[] = [
  { id: "css", label: "CSS Variables", file: "palette.css", mime: "text/css" },
  { id: "tailwind", label: "Tailwind", file: "tailwind.colors.js", mime: "text/javascript" },
  { id: "json", label: "JSON", file: "palette.json", mime: "application/json" },
];

export function ExportPaletteModal({ palette, onClose }: { palette: Palette; onClose: () => void }) {
  const [tab, setTab] = useState<ExportFormat>("css");
  const [copied, setCopied] = useState(false);
  const code = exportPalette(palette, tab);
  const meta = TABS.find((t) => t.id === tab)!;

  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: meta.mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = meta.file;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-foreground/20" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Export palette"
        className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-2xl bg-popover rounded-[2px] shadow-sm animate-modal-fade-in flex flex-col"
        style={{ border: "1px solid hsl(var(--foreground) / 0.25)", maxHeight: "80vh" }}
      >
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "0.5px solid hsl(var(--foreground) / 0.1)" }}>
          <span className="text-sm font-medium uppercase tracking-widest text-foreground/65">Export palette</span>
          <button onClick={onClose} aria-label="Close" className="text-foreground/75 hover:text-foreground transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <div className="flex gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-0.5 text-sm font-medium rounded-[2px] transition-colors ${
                  tab === t.id ? "bg-foreground text-background" : "bg-transparent text-foreground/65 hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button onClick={download} className="flex items-center gap-1.5 text-sm text-foreground/75 hover:text-foreground transition-colors">
              <DownloadSimple size={16} /> Download
            </button>
            <button onClick={copy} className="flex items-center gap-1.5 bg-foreground text-background px-3 py-1.5 text-sm font-medium rounded-[2px] hover:opacity-90 transition-opacity">
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy code"}
            </button>
          </div>
        </div>
        <pre
          className="m-5 p-4 overflow-auto font-mono text-[12px] leading-relaxed text-foreground bg-secondary rounded-[2px] flex-1"
          style={{ border: "1px solid hsl(var(--foreground) / 0.25)" }}
        >
          {code}
        </pre>
      </div>
    </>
  );
}
