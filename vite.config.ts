import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import type { Plugin } from "vite";
import { PAGES, SITE_URL } from "./src/seoPages";

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Swap the base index.html's tags for one page's own. */
function pageHtml(base: string, path: string, title: string, description: string, root?: string) {
  const url = SITE_URL + path;
  let html = base
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`)
    .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(description)}" />`);
  if (root) html = html.replace('<div id="root"></div>', `<div id="root">${root}</div>`);
  return html;
}

/** Renders src/entry-prerender.tsx pages through Vite's SSR loader. Never fails the build. */
async function prerender(paths: string[], warn: (m: string) => void) {
  const out = new Map<string, string>();
  const { createServer } = await import("vite");
  const server = await createServer({
    configFile: false, root: __dirname, mode: "production", logLevel: "silent", appType: "custom",
    server: { middlewareMode: true, hmr: false },
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    esbuild: { jsx: "automatic", jsxDev: false },
  });
  const original = console.error;
  console.error = (...a: unknown[]) => { if (!String(a[0]).includes("useLayoutEffect does nothing on the server")) original(...a); };
  try {
    const mod = (await server.ssrLoadModule("/src/entry-prerender.tsx")) as { render: (p: string) => string };
    for (const p of paths) {
      try { out.set(p, mod.render(p)); } catch (e) { warn(`prerender skipped ${p}: ${(e as Error).message}`); }
    }
  } catch (e) {
    warn(`prerender unavailable: ${(e as Error).message}`);
  } finally {
    console.error = original;
    await server.close();
  }
  return out;
}

/**
 * One static HTML file per tool (colour-generator.html and
 * colour-generator/index.html, etc.) with its own title, description,
 * canonical and prerendered content, for crawlers and link previews that
 * don't run JavaScript. index.html stays as the SPA fallback.
 */
const staticPageMeta = (): Plugin => ({
  name: "static-page-meta",
  apply: "build",
  enforce: "post",
  async generateBundle(_o, bundle) {
    const index = bundle["index.html"];
    if (!index || index.type !== "asset") return this.warn("index.html not found; static pages skipped");
    const base = String(index.source);
    const paths = Object.keys(PAGES);
    const content = await prerender(paths, (m) => this.warn(m));
    for (const p of paths) {
      let root = content.get(p);
      if (root && /\/src\//.test(root)) { this.warn(`prerender skipped ${p}: source asset paths in output`); root = undefined; }
      const { title, description } = PAGES[p as keyof typeof PAGES];
      const source = pageHtml(base, p, title, description, root);
      for (const fileName of [`${p.slice(1)}.html`, `${p.slice(1)}/index.html`]) this.emitFile({ type: "asset", fileName, source });
    }
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), staticPageMeta()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
