/**
 * DEVELOPMENT-ONLY demo data, so every UI state can be seen before real data exists.
 * Applied only when config.showDrafts is true (never in production builds). Values are invented:
 * replace with real stock, sizes and profiles from the backend, then delete this file's entries.
 */
import type { Product } from '@/lib/commerce/types';

export const demo: Record<string, Partial<Product>> = {
  // Sold out
  'white-mood-eau-de-parfum-100ml-unisex': { inStock: false },
  // Low stock
  'golden-musk-100ml-unisex': { stock: 3 },
  // Sizes, scent profile and layering
  'the-legend-eau-de-parfum-100ml-unisex': {
    sizes: [
      { label: '50 ml', price: 48, originalPrice: 60 },
      { label: '100 ml', price: 68, originalPrice: 85 },
    ],
    profile: { longevity: 4, projection: 3 },
    pairsWith: ['golden-musk-100ml-unisex', 'al-aqeedha-from-misk-al-ghazal-best-bakhoor'],
    stock: 5,
  },
  'originales-sultanic': { profile: { longevity: 5, projection: 4 }, pairsWith: ['dukhoon-misk-al-ghazaal'] },
  // Missing image
  'sulthan-variamkunnan-1921': { images: [] },
};
