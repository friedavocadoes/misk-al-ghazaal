import type { Product } from "./types";
/** URL compatibility for the established Originales product pages. */
export const ORIGINALES_ENABLED = true;
export const ORIGINALES_SLUG = "originales";
export function isOriginales(product: Pick<Product, "lineupSlug">) {
  return (
    ORIGINALES_ENABLED && product.lineupSlug?.toLowerCase() === "originales"
  );
}
export function originalesPath(product: Pick<Product, "slug">) {
  return `/originales/${encodeURIComponent(product.slug)}`;
}
export function storefrontProductPath(
  product: Pick<Product, "slug" | "lineupSlug">,
) {
  return isOriginales(product)
    ? originalesPath(product)
    : `/product/${encodeURIComponent(product.slug)}`;
}
