// One-off migration: pulls the hand-written content pages out of the Oxygen
// builder markup and stores them as plain HTML + page CSS in src/data/pages.
// After the migration these files are the source of truth and can be edited directly.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { optimize, pictureHtml, saveMeta } from './lib/images.mjs';
import { WC_URL, getText, localizeLinks, optimizeInlineImages } from './lib/wp.mjs';

const OUT_DIR = path.resolve(import.meta.dirname, '../src/data/pages');
const PAGES = ['gitarren', 'baesse', 'modelle', 'werkzeuge', 'kurse', 'ueber-javelin', 'impressum', 'datenschutzerklaerung', 'agb', 'widerrufsbelehrung'];

const decode = (s = '') => s.replace(/&amp;/g, '&').replace(/&#8211;/g, '–').replace(/&#8217;/g, '’').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

function pageCss(html) {
  return [...html.matchAll(/<style([^>]*)>([\s\S]*?)<\/style>/g)]
    .filter(([, attrs, css]) => {
      const t = css.trim();
      if (/id="jg-[a-z-]+fix"/.test(attrs)) return true;
      // the page's own design system always starts with its custom properties
      return /^:root\{--|^@font-face|^\.jg|^#jv/.test(t) && !t.includes('oxel_horizontal_divider');
    })
    .map(([, , css]) => css.trim().replace(/\/\*# sourceURL=[^*]*\*\//g, ''))
    .join('\n');
}

async function galleryToMarkup(html) {
  const items = [...html.matchAll(/<a href='([^']+)'\s+class='oxy-gallery-item'>[\s\S]*?<img[^>]*data-original-src="([^"]+)"[^>]*alt="([^"]*)"[\s\S]*?<figcaption>([^<]*)<\/figcaption>[\s\S]*?<\/a>/g)];
  if (!items.length) return html;
  const start = html.lastIndexOf('<div', items[0].index);
  const last = items.at(-1);
  const end = html.indexOf('</div>', last.index + last[0].length) + '</div>'.length;
  let out = '<div class="gallery" data-gallery>';
  const shapes = [];
  for (const [, , src, alt, caption] of items) {
    const img = await optimize(src, [300, 600, 1200]);
    if (!img) continue;
    const name = caption.trim();
    shapes.push({ name, ...img });
    const picture = pictureHtml(img, { alt: `Korpusform ${name} – Javelin Guitars`, sizes: '(max-width: 600px) 50vw, 25vw' });
    out += `<a class="gallery__item" href="${img.large}" data-caption="${name}">${picture}<span>${name}</span></a>`;
  }
  out += '</div>';
  // Also used by the landing page (shape marquee)
  await writeFile(path.resolve(import.meta.dirname, '../src/data/shapes.json'), JSON.stringify(shapes, null, 1));
  return html.slice(0, start) + out + html.slice(end);
}

function cleanBuilderMarkup(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<div class="jp-relatedposts"[\s\S]*?<\/div>/g, '')
    .replace(/\s(id|class)=(["'])(?:ct-|inner_content|_rich_text|text_block|headline|div_block|section-|code_block|_gallery)[^"']*\2/g, '')
    .replace(/\sclass=(["'])\s*ct-[^"']*\1/g, '')
    .replace(/<(div|section)>\s*<\/\1>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------------------------------------------------------------------------
// Legal corrections (confirmed by the site owner's side):
// Company and workshop: Javelin Guitars, Inh. Kevin Schmitz, Im Drottental 37, 57080 Siegen.
// ---------------------------------------------------------------------------
let agbHtml = '';

function legalFixes(slug, content) {
  if (slug === 'impressum') {
    // The old Impressum listed an outdated address (Heinrich-Schuetz-Strasse 21).
    const vatId = content.match(/DE\s?\d{9}/)?.[0]?.replace(/\s/g, '') ?? '';
    return `<h1>Impressum</h1>
<h2>Angaben gemäß § 5 DDG</h2>
<p>Javelin Guitars<br>Inhaber: Kevin Schmitz<br>Im Drottental 37<br>57080 Siegen<br>Deutschland</p>
<h2>Kontakt</h2>
<p>Telefon: <a href="tel:+491629379100">+49 162 9379100</a><br>E-Mail: <a href="mailto:kevin@javelinguitars.de">kevin@javelinguitars.de</a></p>
${vatId ? `<h2>Umsatzsteuer</h2>\n<p>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: ${vatId}</p>\n` : ''}<h2>Verantwortlich für den Inhalt</h2>
<p>Kevin Schmitz, Anschrift wie oben</p>`;
  }
  if (slug === 'widerrufsbelehrung' && agbHtml) {
    // The live page is empty; the owner's withdrawal policy and model form are part of the AGB (§6, §7).
    const start = agbHtml.indexOf('§6 Widerrufsrecht');
    const formStart = agbHtml.indexOf('§7', start);
    if (start < 0 || formStart < 0) return content;
    // The section ends at the next separator line (*****) or at §8.
    const rel = agbHtml.slice(formStart).search(/\*{10,}|§8/);
    const end = rel < 0 ? agbHtml.length : formStart + rel;
    const body = agbHtml
      .slice(start, end)
      .replace(/^§6 /, '')
      .replace(/\*{10,}(<br>)*/g, '')
      .replace('§7 Widerrufsformular<br>', '<h2>Muster-Widerrufsformular</h2>')
      .replace(/<br>\s*$/g, '');
    return `<h1>Widerrufsbelehrung</h1>\n<p>Diese Widerrufsbelehrung ist auch Teil unserer <a href="/agb/">Allgemeinen Geschäftsbedingungen</a> (§ 6 und § 7).</p>\n<div>${body}</div>`;
  }
  return content.replace(/Heinrich-Sch(?:ue|ü)tz-Stra(?:ss|ß)e 21/g, 'Im Drottental 37');
}

async function migrate(slug) {
  const html = await getText(`${WC_URL}/${slug}/`);
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? slug);
  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');

  const start = html.indexOf("<section id='inner_content");
  const end = html.indexOf('<section id="section-59-614"');
  let content = html.slice(start, end);
  // Content region contains the builder wrapper; the hand-written pages bring their own <main>.
  const main = content.match(/<main[\s\S]*<\/main>/);
  const isDesigned = Boolean(main);
  content = isDesigned ? main[0] : content.replace(/^<section id='inner_content[^>]*>/, '').replace(/<\/section>\s*$/, '');

  // The live page prints this shortcode as plain text (code blocks don't run shortcodes).
  if (content.includes('[fluentform id="5"]')) {
    const form = await readFile(path.join(import.meta.dirname, 'kurse-form.html'), 'utf8');
    content = content.replace(/\[fluentform id="5"\](<\/p>)?/, form.trim());
  }
  content = await galleryToMarkup(content);
  content = cleanBuilderMarkup(content);
  content = await optimizeInlineImages(localizeLinks(content), [480, 960, 1600], '(max-width: 900px) 100vw, 50vw');
  content = legalFixes(slug, content);
  if (slug === 'agb') agbHtml = content;

  const css = pageCss(html.slice(html.indexOf('<body')));
  const text = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  await writeFile(path.join(OUT_DIR, `${slug}.json`), JSON.stringify({ slug, title, description, layout: isDesigned ? 'designed' : 'prose', css, html: content, empty: text.length < 40 }, null, 1));
  console.log(`- ${slug}: ${content.length} B html, ${css.length} B css${text.length < 40 ? '  (KEIN INHALT!)' : ''}`);
}

await mkdir(OUT_DIR, { recursive: true });
for (const slug of PAGES) await migrate(slug);
await saveMeta();
