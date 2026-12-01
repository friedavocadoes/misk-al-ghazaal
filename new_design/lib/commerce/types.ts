export type Category = 'perfumes' | 'musk' | 'oud' | 'bakhoor' | 'body-spray';

export interface Notes {
  top: string[];
  heart: string[];
  base: string[];
}
export interface Product {
  id: string;
  slug: string;
  /** Old URL folder: "product" or "originales" (kept for SEO). */
  route: 'product' | 'originales';
  name: string;
  category: Category;
  line: 'noorjes' | 'originales' | 'gazaal' | null;
  gender: 'women' | 'men' | 'unisex';
  concentration: string;
  size: string | null;
  price: number;
  originalPrice: number | null;
  currency: 'AED';
  images: string[];
  inStock: boolean;
  /** Units left. 1–5 shows a low-stock note; null/undefined hides it. */
  stock?: number | null;
  /** Other sizes of the same scent. Each may point to its own product slug. */
  sizes?: { label: string; price: number; originalPrice?: number | null; slug?: string }[];
  /** 1–5 scales shown as the scent profile meters. */
  profile?: { longevity: 1 | 2 | 3 | 4 | 5; projection: 1 | 2 | 3 | 4 | 5 } | null;
  /** Products to layer with (slugs). */
  pairsWith?: string[];
  /** True when sizes, profile or stock come from data/demo.ts (development only). */
  demo?: boolean;
  /** Fill in to show the scent pyramid on the product page. */
  notes: Notes | null;
  rating: number | null;
  reviewCount: number;
  description: string | null;
  bestSellerRank: number | null;
}
export interface CartLine {
  slug: string;
  qty: number;
}
export interface OrderInput {
  lines: CartLine[];
  contact: { email: string; phone: string };
  address: { name: string; emirate: string; area: string; street: string; notes?: string; pin?: { lat: number; lng: number } };
  slot?: { day: string; window: string };
  gift: { wrap: boolean; message?: string; hidePrices: boolean };
  payment: 'card' | 'tabby' | 'tamara' | 'cod' | 'apple-pay' | 'google-pay';
  total: number;
}
export interface Order extends OrderInput {
  id: string;
  createdAt: string;
}
