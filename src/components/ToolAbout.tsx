/**
 * Short "How it works" text at the end of each tool (2026-10-17). It gives
 * search engines and AI assistants something to read beyond the controls,
 * and answers the questions people search for. Only claims the code backs:
 * keep it accurate when the tool changes.
 */
export const ToolAbout = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-20 sm:mt-28 pt-10 sm:pt-12 max-w-2xl" style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }}>
    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">{title}</h2>
    <div className="mt-5 space-y-4 text-sm sm:text-base leading-relaxed text-foreground/65">{children}</div>
  </section>
);
