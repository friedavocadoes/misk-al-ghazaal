import type { Product, Variant } from "./types";

export const CONCENTRATIONS = ["Eau Fraîche", "Eau de Cologne", "Eau de Toilette", "Eau de Parfum", "Extrait de Parfum"] as const;
/** Compatibility helper: quantities are untracked; product.outOfStock owns availability. */
export function stockAvailable(_stock:number|null|undefined):boolean { return true; }
export function productAvailable(product: Pick<Product, "variants" | "outOfStock">): boolean {
  return !product.outOfStock;
}
export function defaultVariant(product: Pick<Product, "variants">): Variant | undefined {
  return product.variants[0];
}
export function variantImages(product: Pick<Product, "images">, variant?: Variant): string[] {
  return variant?.useProductImages === false && variant.images?.length ? variant.images : product.images;
}
export function variantLabel(concentration: string, capacity: number | null, custom: string, unit: string = "ml"): string {
  return [concentration, capacity ? `${capacity} ${unit}` : ""].filter(Boolean).join(" · ") || custom.trim() || "Standard";
}
