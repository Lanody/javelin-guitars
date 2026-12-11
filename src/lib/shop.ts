import shopJson from '../data/shop.json';

/** Shape written by scripts/sync-shop.mjs */
export interface OptimizedImage { src: string; srcset: string; avif: string; width: number; height: number; large: string; orig: string }
export interface ProductImage extends OptimizedImage { alt: string; id: number }
export interface Attribute { name: string; options: string[]; variation: boolean; param?: string }
export interface Variation { id: number; attrs: Record<string, string | null>; price: number; regularPrice: number; inStock: boolean; purchasable: boolean; image: (OptimizedImage & { alt: string }) | null }
export interface Product {
  id: number; slug: string; name: string; type: string; sku: string;
  price: number; regularPrice: number; priceMin: number; priceMax: number; onSale: boolean;
  inStock: boolean; purchasable: boolean; stockText: string; soldIndividually: boolean;
  shortDescription: string; description: string; categories: string[]; brands: string[];
  weight: string; dimensions: string; images: ProductImage[]; attributes: Attribute[]; variations: Variation[];
}
export interface Category { id: number; slug: string; name: string; parent: number; count: number; description: string }
const shop = shopJson as unknown as { syncedAt: string; wcUrl: string; categories: Category[]; products: Product[] };

export const WC_URL: string = (import.meta.env.PUBLIC_WC_URL || shop.wcUrl).replace(/\/$/, '');
export const CART_URL = `${WC_URL}/cart/`;

/** Shop not open yet: Shop and cart buttons lead to the coming-soon page. Set to true to open it. */
export const SHOP_OPEN = false;
export const COMING_SOON_URL = '/coming-soon/';
/** Targets for the Shop buttons and the cart icon, depending on SHOP_OPEN. */
export const SHOP_LINK = SHOP_OPEN ? '/shop/' : COMING_SOON_URL;
export const CART_LINK = SHOP_OPEN ? CART_URL : COMING_SOON_URL;
export const products = shop.products;
export const categories = shop.categories;

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
/** Prices from the Store API are in cents. */
export const formatPrice = (cents: number) => eur.format(cents / 100);

export function priceLabel(p: Product): string {
  // Same rule as WooCommerce: products with several variants show a starting price.
  if (p.variations.length > 1) return `ab ${formatPrice(p.priceMin)}`;
  return formatPrice(p.variations.length === 1 ? p.variations[0].price : p.price);
}

export const productUrl = (p: Pick<Product, 'slug'>) => `/produkt/${p.slug}/`;
export const categoryUrl = (slug: string) => `/product-category/${slug}/`;
export const bySlug = (slug: string) => products.find((p) => p.slug === slug);
export const categoryName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

/** Products of a category, including its sub-categories (e.g. Instrumente → Gebraucht). */
export function productsIn(slug: string): Product[] {
  const cat = categories.find((c) => c.slug === slug);
  const childSlugs = cat ? categories.filter((c) => c.parent === cat.id).map((c) => c.slug) : [];
  const slugs = new Set([slug, ...childSlugs]);
  return sortForDisplay(products.filter((p) => p.categories.some((c) => slugs.has(c))));
}

/** Available products first, sold-out ones at the end. */
export function sortForDisplay(list: Product[]): Product[] {
  return [...list].sort((a, b) => Number(b.inStock) - Number(a.inStock));
}

export const isAvailable = (p: Product) => p.inStock && p.purchasable;

/**
 * Product texts come from the WooCommerce editor: the page already has its <h1>, so headings
 * are moved down one level, and links to products/categories that no longer exist are unlinked.
 */
export function cleanDescription(html: string): string {
  const known = new Set([...products.map((p) => productUrl(p)), ...categories.map((c) => categoryUrl(c.slug))]);
  return html
    .replace(/<(\/?)h([1-5])(\s|>)/g, (_, slash, n, end) => `<${slash}h${Math.max(Number(n), 2) + (Number(n) === 1 ? 0 : 1)}${end}`)
    .replace(/<a\b[^>]*href="(\/(?:produkt|product-category)\/[^"#?]+)"[^>]*>([\s\S]*?)<\/a>/g, (all, href, text) =>
      known.has(href.endsWith('/') ? href : href + '/') ? all : text,
    );
}
export const plainText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
