import type { Product as SourceProduct } from "@/lib/types";
export type Category = "perfumes" | "musk" | "oud" | "bakhoor" | "body-spray";

export interface Notes {
  top: string[];
  heart: string[];
  base: string[];
}
export interface Product {
  source: SourceProduct;
  locale?: "en" | "ar";
  variantId?: string;
  id: string;
  slug: string;
  /** Old URL folder: "product" or "originales" (kept for SEO). */
  route: "product" | "originales";
  name: string;
  category: Category;
  line: "noorjes" | "originales" | "gazaal" | null;
  gender: "women" | "men" | "unisex";
  concentration: string;
  size: string | null;
  price: number;
  originalPrice: number | null;
  currency: "AED";
  images: string[];
  inStock: boolean;
  /** 1–5 scales shown as the scent profile meters. */
  profile?: {
    longevity: 1 | 2 | 3 | 4 | 5;
    projection: 1 | 2 | 3 | 4 | 5;
  } | null;
  /** Products to layer with (slugs). */
  pairsWith?: string[];
  /** Fill in to show the scent pyramid on the product page. */
  notes: Notes | null;
  rating: number | null;
  reviewCount: number;
  description: string | null;
  bestSellerRank: number | null;
}
