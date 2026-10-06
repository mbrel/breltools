const NAME = "martina brel";

/**
 * Signature logotype linking back to the main portfolio site. Same type and
 * size as martinaperez.com and the 3D Head Mapper (Redacted Script, text-lg).
 * On hover or keyboard focus each letter rolls up and is replaced by a copy,
 * staggered left to right, so the name "streams" back in like handwriting.
 */
export function PortfolioLogo({ muted = false }: { muted?: boolean }) {
  return (
    <a
      href="https://martinaperez.com/"
      aria-label="Martina Pérez, portfolio"
      className={`group inline-block overflow-hidden align-middle text-lg leading-none ${
        muted ? "text-foreground/65" : "text-foreground"
      }`}
      style={{ fontFamily: "'Redacted Script', cursive" }}
    >
      {NAME.split("").map((ch, i) => {
        const glyph = ch === " " ? " " : ch;
        return (
          <span key={i} className="relative inline-block h-[1.1em] overflow-hidden" aria-hidden>
            <span
              className="block transition-transform duration-300 ease-out group-hover:-translate-y-1/2 group-focus-visible:-translate-y-1/2 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-focus-visible:translate-y-0"
              style={{ transitionDelay: `${i * 28}ms` }}
            >
              <span className="block h-[1.1em]">{glyph}</span>
              <span className="block h-[1.1em]">{glyph}</span>
            </span>
          </span>
        );
      })}
    </a>
  );
}
