import type { Category, Notes } from '@/lib/commerce/types';

/**
 * Real fragrance notes per product, keyed by slug. Fill these in from the
 * product sheets; anything listed here replaces the draft fallback below.
 */
export const productNotes: Record<string, Notes> = {
  // 'amber-oud-100ml-unisex': { top: ['Saffron', 'Bergamot'], heart: ['Rose', 'Oud'], base: ['Amber', 'Musk'] },
};

/** Category notes: shown on every product of that category until its real notes are added to productNotes (live too, owner 1 Dec; DRAFT flag in development only). */
export const categoryNotes: Record<Exclude<Category, 'bakhoor'>, Notes> = {
  perfumes: { top: ['Bergamot', 'Pink pepper'], heart: ['Rose', 'Jasmine'], base: ['Amber', 'White musk'] },
  musk: { top: ['Pear', 'Aldehydes'], heart: ['Orange blossom', 'Iris'], base: ['White musk', 'Vanilla'] },
  oud: { top: ['Saffron', 'Cardamom'], heart: ['Taif rose', 'Oud'], base: ['Agarwood', 'Amber', 'Leather'] },
  'body-spray': { top: ['Citrus', 'Green notes'], heart: ['Freesia', 'Lily'], base: ['Soft musk', 'Cedar'] },
};
