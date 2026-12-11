// Pulls products, variations and categories from the WooCommerce Store API
// and writes src/data/shop.json. Run before every build (npm run sync).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { optimize, saveMeta } from './lib/images.mjs';
import { WC_URL, getJson, getText, localizeLinks, optimizeInlineImages } from './lib/wp.mjs';

const OUT = path.resolve(import.meta.dirname, '../src/data/shop.json');
const API = `${WC_URL}/wp-json/wc/store/v1`;

async function all(endpoint) {
  const items = [];
  for (let page = 1; ; page++) {
    const { data, headers } = await getJson(`${API}/${endpoint}${endpoint.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    items.push(...data);
    if (page >= Number(headers.get('x-wp-totalpages') || 1)) return items;
  }
}

const decode = (s = '') =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&').replace(/&#0?39;|&#8217;/g, '’').replace(/&quot;/g, '"').replace(/&#8211;/g, '–').replace(/&#8230;/g, '…').replace(/&nbsp;/g, ' ');

/** Reads the real request parameter names (attribute_xyz) and option values from the product page. */
async function variationForm(permalink) {
  const html = await getText(permalink);
  const selects = [...html.matchAll(/<select[^>]*\bname="(attribute_[^"]+)"[^>]*>([\s\S]*?)<\/select>/g)];
  return selects.map(([, param, body]) => ({
    param,
    options: [...body.matchAll(/<option[^>]*value="([^"]+)"[^>]*>([^<]*)<\/option>/g)].map(([, value, label]) => ({ value: decode(value), label: decode(label).trim() })),
  }));
}

async function main() {
  console.log(`Sync from ${API}`);
  const [products, categories] = await Promise.all([all('products'), all('products/categories')]);
  console.log(`${products.length} products, ${categories.length} categories`);

  const out = [];
  for (const p of products) {
    process.stdout.write(`- ${p.slug} `);
    const images = [];
    for (const im of p.images) {
      const o = await optimize(im.src, [400, 800, 1400]);
      if (o) images.push({ ...o, alt: decode(im.alt || im.name || p.name), id: im.id });
    }

    let attributes = p.attributes.map((a) => ({ name: decode(a.name), options: a.terms.map((t) => decode(t.name)), variation: a.has_variations }));
    let variations = [];
    if (p.type === 'variable') {
      const form = await variationForm(p.permalink);
      const varAttrs = attributes.filter((a) => a.variation);
      varAttrs.forEach((a, i) => {
        if (!form[i]) return;
        a.param = form[i].param;
        a.options = form[i].options.map((o) => o.value);
      });
      for (const v of p.variations) {
        const { data: d } = await getJson(`${API}/products/${v.id}`);
        const image = d.images?.[0] && d.images[0].id !== p.images[0]?.id ? await optimize(d.images[0].src, [400, 800, 1400]) : null;
        const attrs = {};
        for (const va of v.attributes) {
          const a = varAttrs.find((x) => x.name === decode(va.name));
          if (a?.param) attrs[a.param] = va.value === null ? null : decode(va.value);
        }
        variations.push({
          id: v.id,
          attrs,
          price: Number(d.prices.price),
          regularPrice: Number(d.prices.regular_price),
          inStock: d.is_in_stock,
          purchasable: d.is_purchasable,
          image: image ? { ...image, alt: decode(d.images[0].alt || d.images[0].name) } : null,
        });
      }
      process.stdout.write(`(${variations.length} Varianten) `);
    }

    const prices = variations.length ? variations.filter((v) => v.purchasable).map((v) => v.price) : [Number(p.prices.price)];
    const description = await optimizeInlineImages(localizeLinks(p.description || ''));
    out.push({
      id: p.id,
      slug: p.slug,
      name: decode(p.name),
      type: p.type,
      sku: p.sku,
      price: Number(p.prices.price),
      regularPrice: Number(p.prices.regular_price),
      priceMin: Math.min(...prices),
      priceMax: Math.max(...prices),
      onSale: p.on_sale,
      inStock: p.is_in_stock,
      purchasable: p.is_purchasable,
      stockText: p.stock_availability?.text || '',
      soldIndividually: p.sold_individually,
      shortDescription: localizeLinks(p.short_description || ''),
      description,
      categories: p.categories.map((c) => c.slug),
      brands: (p.brands || []).map((b) => decode(b.name)),
      weight: p.formatted_weight || '',
      dimensions: p.formatted_dimensions || '',
      images,
      attributes,
      variations,
    });
    console.log('ok');
  }

  const data = {
    syncedAt: new Date().toISOString(),
    wcUrl: WC_URL,
    categories: categories.map((c) => ({ id: c.id, slug: c.slug, name: decode(c.name), parent: c.parent, count: c.count, description: c.description })),
    products: out,
  };
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data, null, 1));
  await saveMeta();
  console.log(`Wrote ${path.relative(process.cwd(), OUT)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
