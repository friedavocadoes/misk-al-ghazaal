/**
 * Data adapter. Every page and component reads product data through these functions.
 * To connect a real backend (Shopify, WooCommerce, custom), replace the bodies here;
 * no UI code needs to change.
 */
import raw from '@/data/products.json';
import { demo } from '@/data/demo';
import { config } from '@/lib/config';
import type { Product, Category, OrderInput, Order } from './types';

// Musk is not a category of its own (owner, 27 Nov): musk products are sold as perfumes.
// Originales main photos were shot on a stone backdrop; these cut-outs on transparent replace them so the
// bottles sit on the White image wells like every other product (owner, 30 Nov). Other gallery shots are unchanged.
const CUTOUT: Record<string, string> = {
  'originales-ambrato': '/products/originales-ambrato.webp',
  'originales-lazvaro': '/products/originales-lazvaro.webp',
  'originales-lustra': '/products/originales-lustra.webp',
  'originales-sultanic': '/products/originales-sultanic.webp',
};
const withCutout = (p: Product): Product => (CUTOUT[p.slug] ? { ...p, images: [CUTOUT[p.slug], ...p.images.slice(1)] } : p);
const base: Product[] = (raw as Product[]).map((p) => withCutout(p.category === 'musk' ? { ...p, category: 'perfumes' } : p));
const products: Product[] = config.showDrafts
  ? base.map((p) => (demo[p.slug] ? { ...p, ...demo[p.slug], demo: true } : p))
  : base;

export const categories: Category[] = ['perfumes', 'oud', 'bakhoor', 'body-spray'];

export function getProducts(): Product[] {
  return products;
}
export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
export function getByCategory(category: string): Product[] {
  return products.filter((p) => p.category === category);
}
export function getByLine(line: string): Product[] {
  // "Misk Al Gazaal" is the house range: every perfume and oud not in a named line.
  if (line === 'misk-al-gazaal') return products.filter((p) => !p.line && p.category !== 'bakhoor');
  return products.filter((p) => p.line === line);
}
export function getBestSellers(limit = 8): Product[] {
  return products
    .filter((p) => p.bestSellerRank)
    .sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99))
    .slice(0, limit);
}
export function getRelated(p: Product, limit = 4): Product[] {
  return products.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, limit);
}
/** Pairing for "Complete the ritual": a perfume gets a bakhoor, a bakhoor gets a perfume. */
export function getRitualPartner(p: Product): Product | undefined {
  const want = p.category === 'bakhoor' ? 'oud' : 'bakhoor';
  return products.find((x) => x.category === want && x.slug !== p.slug);
}

const aliases: Record<string, string[]> = {
  oud: ['oudh', 'oodh', 'عود'],
  musk: ['misk', 'مسك'],
  bakhoor: ['bukhoor', 'bakhour', 'بخور'],
  dukhoon: ['دخون'],
  perfume: ['عطر', 'parfum'],
};
export function searchProducts(q: string): Product[] {
  let term = q.trim().toLowerCase();
  if (!term) return [];
  for (const [key, list] of Object.entries(aliases)) if (list.includes(term)) term = key;
  return products.filter((p) =>
    [p.name, p.category, p.concentration, p.line ?? ''].join(' ').toLowerCase().includes(term),
  );
}

/** INTEGRATION POINT: submit the order to the backend and payment provider. */
export async function placeOrder(input: OrderInput): Promise<Order> {
  await new Promise((r) => setTimeout(r, 900));
  return { ...input, id: `MAG-${Date.now().toString().slice(-6)}`, createdAt: new Date().toISOString() };
}
/** INTEGRATION POINT: newsletter / back-in-stock sign-up. */
export async function subscribe(_email: string, _topic: 'newsletter' | 'back-in-stock', _slug?: string) {
  await new Promise((r) => setTimeout(r, 500));
  return { ok: true };
}
