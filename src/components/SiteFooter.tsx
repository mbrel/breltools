import { usePostHog } from "posthog-js/react";
import { PortfolioLogo } from "@/components/PortfolioLogo";

export function SiteFooter() {
  const posthog = usePostHog();
  return (
    <footer>
      <div className="mx-auto max-w-[1200px] px-6 md:px-12 lg:px-24">
        <div style={{ borderTop: "0.5px solid hsl(var(--foreground) / 0.1)" }} />
        <div className="flex flex-col items-center gap-4 py-16 text-center sm:flex-row sm:justify-between sm:text-left">
          <PortfolioLogo muted />
          <p className="text-sm text-foreground/65">
            An experiment by{" "}
            <a
              href="https://martinaperez.com/me"
              onClick={() => posthog?.capture("attribution_clicked")}
              className="font-semibold text-foreground underline underline-offset-2 decoration-current/30 transition-colors hover:text-foreground/50"
            >
              Martina Pérez
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
