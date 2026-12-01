'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartLine } from './commerce/types';
import { getProduct } from './commerce';
import { track, toItem } from './analytics';

interface CartState {
  lines: CartLine[];
  giftWrap: boolean;
  open: boolean;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  setGiftWrap: (v: boolean) => void;
  setOpen: (v: boolean) => void;
}

export const GIFT_WRAP_PRICE = 15; // TODO: confirm gift wrap price (AED)

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      giftWrap: false,
      open: false,
      add: (slug, qty = 1) =>
        set((s) => {
          const p = getProduct(slug);
          if (p) track('add_to_cart', { items: [toItem(p, qty)] });
          const found = s.lines.find((l) => l.slug === slug);
          const lines = found
            ? s.lines.map((l) => (l.slug === slug ? { ...l, qty: l.qty + qty } : l))
            : [...s.lines, { slug, qty }];
          return { lines, open: true };
        }),
      setQty: (slug, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.slug !== slug) : s.lines.map((l) => (l.slug === slug ? { ...l, qty } : l)),
        })),
      remove: (slug) => set((s) => ({ lines: s.lines.filter((l) => l.slug !== slug) })),
      clear: () => set({ lines: [], giftWrap: false }),
      setGiftWrap: (giftWrap) => set({ giftWrap }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'mag-cart', partialize: (s) => ({ lines: s.lines, giftWrap: s.giftWrap }) },
  ),
);

export function cartTotals(lines: CartLine[], giftWrap: boolean) {
  let subtotal = 0;
  let savings = 0;
  let count = 0;
  for (const l of lines) {
    const p = getProduct(l.slug);
    if (!p) continue;
    subtotal += p.price * l.qty;
    if (p.originalPrice) savings += (p.originalPrice - p.price) * l.qty;
    count += l.qty;
  }
  const total = subtotal + (giftWrap && lines.length ? GIFT_WRAP_PRICE : 0);
  return { subtotal, savings, count, total };
}

interface WishState {
  slugs: string[];
  toggle: (slug: string) => void;
}
export const useWishlist = create<WishState>()(
  persist(
    (set) => ({
      slugs: [],
      toggle: (slug) =>
        set((s) => ({ slugs: s.slugs.includes(slug) ? s.slugs.filter((x) => x !== slug) : [...s.slugs, slug] })),
    }),
    { name: 'mag-wishlist' },
  ),
);

interface RecentState {
  slugs: string[];
  push: (slug: string) => void;
}
export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      slugs: [],
      push: (slug) => set((s) => ({ slugs: [slug, ...s.slugs.filter((x) => x !== slug)].slice(0, 8) })),
    }),
    { name: 'mag-recent' },
  ),
);
