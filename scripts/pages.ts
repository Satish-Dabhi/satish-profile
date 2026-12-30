import fs from "node:fs";
import path from "node:path";

import { createServer, type Plugin, type ResolvedConfig } from "vite";

interface Page {
  path: string;
  title: string;
  description: string;
  url: string;
  changed: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/**
 * Writes a real page for /projects, /blog and every post, plus the sitemap.
 * Without them GitHub Pages answers those addresses with 404.html: it looks right to a visitor,
 * but search engines see "not found" and shared posts get the home page's preview.
 */
export function pages(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "pages",
    apply: "build",
    configResolved: (c) => void (config = c),
    async closeBundle() {
      const server = await createServer({
        configFile: false,
        base: config.base,
        root: config.root,
        logLevel: "error",
        resolve: { alias: config.resolve.alias },
        server: { middlewareMode: true, hmr: false, ws: false },
        optimizeDeps: { noDiscovery: true },
        appType: "custom",
      });
      try {
        const seo = await server.ssrLoadModule("/src/os/seo.ts"),
          list: Page[] = seo.pages(),
          out = path.resolve(config.root, config.build.outDir),
          home = fs.readFileSync(path.join(out, "index.html"), "utf8");
        const write = (file: string, text: string) => {
          fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
          fs.writeFileSync(path.join(out, file), text);
        };
        for (const p of list) {
          if (!p.path) continue;
          let html = home;
          const set = (find: RegExp, value: string) => {
            if (!find.test(html)) throw new Error(`pages: ${find} is missing from index.html`);
            html = html.replace(find, (_, a, b) => a + esc(value) + b);
          };
          set(/(<title>)[^<]*(<\/title>)/, p.title);
          set(/(<meta name="description"\s+content=")[^"]*(")/, p.description);
          for (const kind of ['property="og:', 'name="twitter:']) {
            set(new RegExp(`(<meta ${kind}title"\\s+content=")[^"]*(")`), p.title);
            set(new RegExp(`(<meta ${kind}description"\\s+content=")[^"]*(")`), p.description);
            set(new RegExp(`(<meta ${kind}url"\\s+content=")[^"]*(")`), p.url);
          }
          set(/(<link rel="canonical"\s+href=")[^"]*(")/, p.url);
          /* /blog is also a folder of posts, so it needs both forms */
          write(`${p.path}.html`, html);
          if (list.some((q) => q.path.startsWith(`${p.path}/`))) write(`${p.path}/index.html`, html);
        }
        write(
          "sitemap.xml",
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list
            .map((p) => `  <url>\n    <loc>${esc(p.url)}</loc>\n    <lastmod>${p.changed}</lastmod>\n  </url>\n`)
            .join("")}</urlset>\n`,
        );
      } finally {
        await server.close();
      }
    },
  };
}
