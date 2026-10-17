/**
 * Renders each tool page to HTML at build time (loaded by vite.config.ts
 * through Vite's SSR loader; the browser never imports this file), so
 * crawlers that don't run JavaScript can read it. main.tsx still mounts with
 * createRoot, which replaces it with the same live page.
 */
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index";
import ColorGenerator from "./pages/ColorGenerator";
import N8nCostEstimator from "./pages/N8nCostEstimator";

export const PRERENDER: Record<string, () => JSX.Element> = {
  "/colour-generator": () => <ColorGenerator />,
  "/n8n-cost-estimator": () => <N8nCostEstimator />,
  "/px-to-tailwind": () => <Index />,
};

export const render = (path: string): string => {
  const page = PRERENDER[path];
  if (!page) throw new Error(`no prerender entry for ${path}`);
  return renderToString(
    <MemoryRouter initialEntries={[path]}>
      <TooltipProvider>{page()}</TooltipProvider>
    </MemoryRouter>,
  );
};
