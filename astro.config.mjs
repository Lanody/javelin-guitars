import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

const SITE = process.env.SITE_URL || 'https://javelinguitars.de';
// Pages that are not indexed: 404 and content pages that are still empty (noindex)
const emptyPages = readdirSync('./src/data/pages')
  .map((f) => JSON.parse(readFileSync(`./src/data/pages/${f}`, 'utf8')))
  .filter((p) => p.empty)
  .map((p) => `/${p.slug}/`);
const EXCLUDE = ['/404/', '/coming-soon/', ...emptyPages];

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // All CSS is inlined into the HTML: no render-blocking stylesheet request.
    inlineStylesheets: 'always',
  },
  prefetch: {
    // Fallback for browsers without Speculation Rules: prefetch internal links on hover.
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  integrations: [
    sitemap({
      filter: (page) => !EXCLUDE.some((p) => new URL(page).pathname === p),
      changefreq: 'weekly',
      serialize(item) {
        const path = new URL(item.url).pathname;
        item.priority = path === '/' ? 1 : path === '/shop/' || /^\/(gitarren|baesse)\/$/.test(path) ? 0.9 : path.startsWith('/produkt/') || path.startsWith('/product-category/') ? 0.8 : 0.5;
        return item;
      },
    }),
  ],
});
