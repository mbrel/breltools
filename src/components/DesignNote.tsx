import { useEffect, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";

/**
 * "Design note" at the end of each tool (2026-10-17, replaced a "How it
 * works" heading + paragraphs that read like a manual). Same pattern as the
 * three-minute rule in Martina's portfolio article: a box on a faint dot
 * grid, a thin bulb in a ring and a mono label, here in Brel Tools' own
 * achromatic palette. The first time it scrolls into view a short line
 * travels once around the border and the bulb lights.
 *
 * Content: the maker's decisions, in first person, two or three sentences.
 * It also gives search engines and AI assistants text to read, so keep it
 * accurate when the tool changes.
 */
export const DesignNote = ({ children }: { children: React.ReactNode }) => {
  const ref = useRef<HTMLElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLit(true);
          obs.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <aside
      ref={ref}
      className="relative mt-20 sm:mt-28 max-w-2xl px-6 py-6 sm:px-7"
      style={{
        border: "1px solid hsl(var(--foreground) / 0.1)",
        borderRadius: "2px",
        backgroundImage: "radial-gradient(hsl(var(--foreground) / 0.12) 0.8px, transparent 0.8px)",
        backgroundSize: "14px 14px",
        backgroundPosition: "7px 7px",
      }}
    >
      <svg width="100%" height="100%" className="pointer-events-none absolute inset-0" aria-hidden="true">
        <rect
          x="0" y="0" width="100%" height="100%" rx={2} ry={2}
          fill="none"
          stroke="hsl(var(--foreground) / 0.55)"
          strokeWidth={1.25}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="12 88"
          strokeDashoffset={100}
          className={lit ? "design-note-trace" : ""}
          style={{ opacity: 0 }}
        />
      </svg>
      <div className="flex items-center gap-3 mb-4">
        <span
          aria-hidden="true"
          className="grid place-items-center shrink-0"
          style={{
            width: 34,
            height: 34,
            borderRadius: 17,
            background: "hsl(var(--background))",
            border: `1px solid hsl(var(--foreground) / ${lit ? 0.35 : 0.14})`,
            transition: "border-color 600ms ease 900ms",
          }}
        >
          <Lightbulb
            size={17}
            strokeWidth={1.4}
            style={{
              color: `hsl(var(--foreground) / ${lit ? 0.9 : 0.55})`,
              fill: lit ? "hsl(var(--foreground) / 0.1)" : "transparent",
              transition: "color 600ms ease 900ms, fill 600ms ease 900ms",
            }}
          />
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-foreground/60">Design note</span>
      </div>
      <div className="space-y-3 text-sm sm:text-base leading-relaxed text-foreground/75">{children}</div>
    </aside>
  );
};
