/**
 * Title and description for every public tool page. Single source for the
 * <Seo> component in App.tsx and for the `staticPageMeta` build step in
 * vite.config.ts, which writes them (plus the page's prerendered content)
 * into a static HTML file per page, so crawlers and link previews that
 * don't run JavaScript see the right page. Keep in sync with public/sitemap.xml.
 */
export const SITE_URL = "https://tools.martinaperez.com";

export const PAGES = {
  "/colour-generator": {
    title: "Accessible Colour Palette Generator | Brel Tools",
    description:
      "Generate logic-based, accessible colour systems from a base colour and mood. Create production-ready palettes with contrast checks.",
  },
  "/n8n-cost-estimator": {
    title: "n8n Pricing Calculator: Workflow Cost Estimator | Brel Tools",
    description:
      "Free n8n pricing calculator. Describe or upload a workflow and get its monthly cost: the n8n Cloud plan plus OpenAI, Gmail, Slack and other services, by run volume.",
  },
  "/px-to-tailwind": {
    title: "PX to Tailwind Converter | Brel Tools",
    description: "Convert pixel values to Tailwind CSS spacing and sizing classes quickly.",
  },
} as const;

export type PagePath = keyof typeof PAGES;
