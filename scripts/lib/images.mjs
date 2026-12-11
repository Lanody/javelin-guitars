// Downloads a remote image once, writes responsive WebP variants to public/media
// and returns the metadata needed for <img srcset>. Everything is cached on disk,
// so repeated syncs only process new images.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC_CACHE = path.join(ROOT, '.cache/src');
const OUT_DIR = path.join(ROOT, 'public/media');
const META_FILE = path.join(ROOT, '.cache/images.json');

let meta = null;
async function loadMeta() {
  if (meta) return meta;
  meta = existsSync(META_FILE) ? JSON.parse(await readFile(META_FILE, 'utf8')) : {};
  return meta;
}
export async function saveMeta() {
  if (meta) await writeFile(META_FILE, JSON.stringify(meta, null, 1));
}

// i0.wp.com proxies are only a CDN in front of the original upload; fetch the
// original directly at a bounded size instead.
export function normalizeUrl(url) {
  url = url.replace(/&amp;/g, '&');
  const m = url.match(/^https?:\/\/i\d\.wp\.com\/(.+?)(\?.*)?$/);
  if (m) url = 'https://' + m[1];
  return url.split('?')[0];
}

async function download(url) {
  const file = path.join(SRC_CACHE, createHash('sha1').update(url).digest('hex'));
  if (existsSync(file)) return readFile(file);
  for (let attempt = 1; ; attempt++) {
    try {
      let res = await fetch(url, { headers: { 'User-Agent': 'javelin-astro-sync' } });
      // The server has some uploads stored as .jpg while WordPress references .JPG
      if (res.status === 404 && /\.[A-Z]+$/.test(url)) {
        const lower = url.replace(/\.[A-Z]+$/, (e) => e.toLowerCase());
        res = await fetch(lower, { headers: { 'User-Agent': 'javelin-astro-sync' } });
        if (res.ok) console.warn(`  ~ ${path.basename(url)}: only found with lowercase extension`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      await mkdir(SRC_CACHE, { recursive: true });
      await writeFile(file, buf);
      return buf;
    } catch (err) {
      if (attempt >= 3) throw new Error(`Download failed: ${url} (${err.message})`);
    }
  }
}

/**
 * Every width is written as AVIF (preferred by modern browsers, ~30 % smaller)
 * and WebP (fallback). Use the result with <picture>: avif in <source>, webp in <img>.
 * @param {string} url remote image url
 * @param {number[]} widths target widths (never upscaled)
 * @returns {Promise<{src:string, srcset:string, avif:string, width:number, height:number, large:string, orig:string} | null>}
 */
export async function optimize(url, widths = [400, 800, 1400]) {
  if (!url) return null;
  url = normalizeUrl(url);
  const key = 'v2|' + url + '|' + widths.join(',');
  const m = await loadMeta();
  if (m[key] && m[key].files.every((f) => existsSync(path.join(OUT_DIR, f)))) return m[key].out;

  let input;
  try {
    input = await download(url);
  } catch (err) {
    console.warn('  ! ' + err.message);
    return null;
  }
  const img = sharp(input, { failOn: 'none' }).rotate();
  const { width: ow, height: oh } = await img.metadata();
  const hash = createHash('sha1').update(url).digest('hex').slice(0, 10);
  const base = path.basename(url).replace(/\.[a-z]+$/i, '').replace(/[^a-z0-9-]+/gi, '-').slice(0, 40).toLowerCase();
  const useWidths = [...new Set(widths.map((w) => Math.min(w, ow)))];

  await mkdir(OUT_DIR, { recursive: true });
  const files = [];
  for (const w of useWidths) {
    const name = `${base}-${hash}-${w}`;
    const resized = img.clone().resize({ width: w, withoutEnlargement: true });
    await resized.clone().webp({ quality: 74, effort: 5 }).toFile(path.join(OUT_DIR, name + '.webp'));
    await resized.clone().avif({ quality: 52, effort: 4 }).toFile(path.join(OUT_DIR, name + '.avif'));
    files.push({ name, w });
  }
  const largest = files[files.length - 1];
  const out = {
    src: `/media/${(files.find((f) => f.w >= 800) ?? largest).name}.webp`,
    srcset: files.map((f) => `/media/${f.name}.webp ${f.w}w`).join(', '),
    avif: files.map((f) => `/media/${f.name}.avif ${f.w}w`).join(', '),
    width: largest.w,
    height: Math.round((oh / ow) * largest.w),
    large: `/media/${largest.name}.webp`,
    orig: url,
  };
  m[key] = { out, files: files.flatMap((f) => [f.name + '.webp', f.name + '.avif']) };
  return out;
}

/** <picture> markup for HTML strings (migrated content). */
export function pictureHtml(img, { alt = '', sizes = '100vw', cls = '', loading = 'lazy' } = {}) {
  const a = alt.replace(/"/g, '&quot;');
  return `<picture><source type="image/avif" srcset="${img.avif}" sizes="${sizes}"><img src="${img.src}" srcset="${img.srcset}" sizes="${sizes}" width="${img.width}" height="${img.height}" alt="${a}" loading="${loading}" decoding="async"${cls ? ` class="${cls}"` : ''}></picture>`;
}
