// SEO audit over the built site (dist/). Run after `npm run build`: npm run audit
// Fails (exit 1) on errors; warnings are informational.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(import.meta.dirname, '../dist');
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f === 'index.html') files.push(p);
  }
})(DIST);

const sitemap = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(path.join(DIST, f), 'utf8')).join('');
const inSitemap = new Set([...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]));

const errors = [];
const warnings = [];
const titles = new Map();
const descs = new Map();
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

for (const file of files) {
  const url = '/' + path.relative(DIST, path.dirname(file)).split(path.sep).join('/') + '/';
  const route = url === '//' ? '/' : url;
  const html = readFileSync(file, 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const err = (m) => errors.push(`${route}: ${m}`);
  const warn = (m) => warnings.push(`${route}: ${m}`);

  const noindex = /<meta name="robots" content="noindex/.test(head);
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const desc = decode(head.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');

  if (!title) err('kein <title>');
  else if (title.length > 70) warn(`Titel zu lang (${title.length}): ${title}`);
  else if (title.length < 25) warn(`Titel kurz (${title.length}): ${title}`);
  if (!desc) err('keine meta description');
  else if (desc.length > 165) warn(`Description zu lang (${desc.length})`);
  else if (desc.length < 70) warn(`Description kurz (${desc.length}): ${desc}`);
  if (!noindex) {
    titles.set(title, [...(titles.get(title) ?? []), route]);
    descs.set(desc, [...(descs.get(desc) ?? []), route]);
  }

  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) err(`${h1} × <h1> (erwartet: genau 1)`);
  if (!/<link rel="canonical" href="[^"]+"/.test(head)) err('kein canonical');
  if (!/<meta property="og:image" content="https?:\/\//.test(head)) err('kein og:image');
  if (!/<html lang="de"/.test(html)) err('lang fehlt');

  for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\ssrc=/.test(img)) continue; // e.g. the empty lightbox image
    if (!/\salt(=|\s|>)/.test(img)) err(`Bild ohne alt: ${img.slice(0, 90)}`);
    if (!/\swidth=/.test(img) || !/\sheight=/.test(img)) warn(`Bild ohne width/height (Layout-Shift): ${img.slice(0, 80)}`);
  }

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch { err('ungültiges JSON-LD'); }
  }

  for (const [, href] of html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)) {
    const target = path.join(DIST, decodeURI(href));
    if (!existsSync(target.endsWith(path.sep) || href.endsWith('/') ? path.join(target, 'index.html') : target)) err(`toter interner Link: ${href}`);
  }

  if (noindex && inSitemap.has(route)) err('noindex, steht aber in der Sitemap');
  if (!noindex && route !== '/404/' && !inSitemap.has(route)) warn('fehlt in der Sitemap');
}

for (const [t, routes] of titles) if (routes.length > 1) errors.push(`Doppelter Titel "${t}": ${routes.join(', ')}`);
for (const [d, routes] of descs) if (routes.length > 1) warnings.push(`Doppelte Description: ${routes.join(', ')}`);

console.log(`${files.length} Seiten geprüft, ${inSitemap.size} in der Sitemap`);
if (warnings.length) console.log(`\nHinweise (${warnings.length}):\n  ` + [...new Set(warnings)].join('\n  '));
if (errors.length) {
  console.log(`\nFehler (${errors.length}):\n  ` + [...new Set(errors)].join('\n  '));
  process.exit(1);
}
console.log('\nKeine Fehler.');
