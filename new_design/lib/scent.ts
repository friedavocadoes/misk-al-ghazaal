import type { Product } from './commerce/types';

/** Scent families used by the shop filter and the scent finder. */
export const FAMILIES = ['oud', 'amber', 'floral', 'fresh'] as const;
export type Family = (typeof FAMILIES)[number];

const WORDS: Record<Family, RegExp> = {
  oud: /oud|agar|عود|bakhoor|bukhoor|dukhoon|wood|sandal|cedar/i,
  floral: /floral|rose|ward|jasmine|petal|bouquet|banaat|garden|pink|maya|hob|iris|lily|orchid|ورد/i,
  amber: /amber|vanilla|tonka|resin|saffron|spice|honey|sultan|عنبر/i,
  fresh: /fresh|citrus|bergamot|lemon|marine|aqua|blue|mint|green|legend/i,
};

/**
 * Families a product belongs to (one or more). Real notes are read first; until a product has notes,
 * its category and name decide. Adding notes to the catalogue improves results with no code change.
 */
export function familiesOf(p: Product): Family[] {
  const notes = p.notes ? [...p.notes.top, ...p.notes.heart, ...p.notes.base].join(' ') : '';
  const text = `${notes} ${p.name}`;
  const out = new Set<Family>();
  if (p.category === 'oud' || p.category === 'bakhoor') out.add('oud');
  for (const f of FAMILIES) if (WORDS[f].test(text)) out.add(f);
  return [...out];
}
