import logoSvg from "@/assets/logo.svg";

/** Signature logo linking back to the main portfolio site. */
export function PortfolioLogo({ className = "" }: { className?: string }) {
  return (
    <a
      href="https://martinaperez.com/"
      className={`inline-block hover:opacity-60 transition-opacity ${className}`}
      aria-label="Martina Pérez"
    >
      <img src={logoSvg} alt="" className="h-4" />
    </a>
  );
}
