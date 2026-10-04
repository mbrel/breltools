import { LinkedinLogo } from "@phosphor-icons/react";
import { usePostHog } from "posthog-js/react";
import logoSvg from "@/assets/logo.svg";

export function SiteFooter() {
  const posthog = usePostHog();
  return (
    <footer>
      <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-24">
        <div style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
        <div className="flex items-center justify-between py-16">
          <a
            href="https://martinaperez.com/me"
            onClick={() => posthog?.capture("attribution_clicked")}
            className="flex items-center gap-2 text-foreground/65 hover:text-foreground transition-colors"
          >
            <img src={logoSvg} alt="" className="h-3" />
            <span className="text-xs">An experiment by Martina Pérez</span>
          </a>
          <a
            href="https://www.linkedin.com/in/martinabrel/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Martina Pérez on LinkedIn"
            className="text-foreground hover:text-foreground/50 transition-colors"
          >
            <LinkedinLogo size={20} />
          </a>
        </div>
      </div>
    </footer>
  );
}
