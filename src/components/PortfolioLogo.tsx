/**
 * Signature logotype linking back to the main portfolio site. Same type and
 * size as martinaperez.com and the 3D Head Mapper (Redacted Script, text-lg).
 * On hover or keyboard focus the signature is rewritten left to right, like a
 * pen signing it (see .signature-write in index.css).
 */
export function PortfolioLogo({ muted = false }: { muted?: boolean }) {
  return (
    <a
      href="https://martinaperez.com/"
      aria-label="Martina Pérez, portfolio"
      data-signature="martina brel"
      className={`signature-write inline-block text-lg ${muted ? "text-foreground/65" : "text-foreground"}`}
      style={{ fontFamily: "'Redacted Script', cursive" }}
    >
      <span className="signature-ink">martina brel</span>
    </a>
  );
}
