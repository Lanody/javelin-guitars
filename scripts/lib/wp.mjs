// Shared helpers for talking to the WordPress/WooCommerce backend.
import { optimize, pictureHtml } from './images.mjs';

export const WC_URL = (process.env.WC_URL || 'https://javelinguitars.de').replace(/\/$/, '');

// Paths that are rendered by the static site. Everything else (cart, checkout,
// account, uploads ...) stays on the WooCommerce backend.
const STATIC_PREFIXES = [
  '/', '/shop/', '/produkte/', '/produkt/', '/product-category/', '/gitarren/', '/baesse/',
  '/modelle/', '/werkzeuge/', '/kurse/', '/ueber-javelin/', '/impressum/',
  '/datenschutzerklaerung/', '/agb/', '/widerrufsbelehrung/',
];

function isStaticPath(p) {
  if (p === '/' || p === '') return true;
  return STATIC_PREFIXES.some((s) => s !== '/' && p.startsWith(s));
}

/** Rewrite absolute links to the old site into site-relative links (where we serve them). */
export function localizeLinks(html) {
  return html.replace(/(href=["'])(https?:\/\/(?:www\.)?javelinguitars\.de)(\/[^"'#?]*)?([^"']*)(["'])/g, (_all, pre, _origin, p = '/', rest, q) => {
    if (isStaticPath(p)) return pre + p + rest + q;
    return pre + WC_URL + p + rest + q;
  });
}

export async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'javelin-astro-sync' } });
    if (res.ok) return { data: await res.json(), headers: res.headers };
    if (attempt >= 3) throw new Error(`${url}: HTTP ${res.status}`);
  }
}

export async function getText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'javelin-astro-sync' } });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

/** Replace <img> tags inside HTML with optimized, lazy-loaded responsive images. */
export async function optimizeInlineImages(html, widths = [400, 800, 1400], sizes = '(max-width: 900px) 100vw, 800px') {
  const tags = [...html.matchAll(/<img\b[^>]*>/gi)];
  for (const [tag] of tags) {
    const attr = (n) => tag.match(new RegExp(`\\s${n}=["']([^"']*)["']`, 'i'))?.[1];
    const src = attr('data-original-src') || attr('src');
    if (!src || src.startsWith('data:') || src.startsWith('/media/')) continue;
    const img = await optimize(src, widths);
    if (!img) continue;
    html = html.replace(tag, pictureHtml(img, { alt: attr('alt') ?? '', sizes, cls: attr('class') }));
  }
  return html;
}
