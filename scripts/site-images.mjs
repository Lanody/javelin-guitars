// Optimizes the editorial images used by the landing page and layout
// (hero, workshop shots, social preview) and writes src/data/site-images.json.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { optimize, saveMeta } from './lib/images.mjs';
import { WC_URL } from './lib/wp.mjs';

const IMAGES = {
  heroBody: { url: `${WC_URL}/wp-content/uploads/2026/08/IMG_2644-scaled.jpeg`, widths: [480, 800, 1200, 1600] },
  bassBody: { url: `${WC_URL}/wp-content/uploads/2026/08/img_2672.jpg`, widths: [480, 800, 1200] },
  workbench: { url: `${WC_URL}/wp-content/uploads/2026/08/img_2673.jpg`, widths: [480, 800, 1200] },
};

const out = {};
for (const [key, { url, widths }] of Object.entries(IMAGES)) {
  out[key] = await optimize(url, widths);
  console.log(`- ${key}: ${out[key] ? 'ok' : 'FEHLT'}`);
}

// Social preview (Open Graph): 1200×630 JPEG, because not every platform reads AVIF/WebP.
const og = path.resolve(import.meta.dirname, '../public/og-default.jpg');
const heroSrc = path.resolve(import.meta.dirname, '../public', out.heroBody.large.slice(1));
await sharp(heroSrc)
  .resize(1200, 630, { fit: 'cover', position: 'attention' })
  .composite([{ input: path.resolve(import.meta.dirname, '../public/logo.webp'), gravity: 'southeast' }])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(og);
out.ogDefault = '/og-default.jpg';

await writeFile(path.resolve(import.meta.dirname, '../src/data/site-images.json'), JSON.stringify(out, null, 1));
await saveMeta();
