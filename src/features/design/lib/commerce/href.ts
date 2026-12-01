import type { Product } from "./types";

/** Product URL (keeps the old /product/... and /originales/... paths). Safe on server and client. */
export function productHref(p: Pick<Product, "route" | "slug">) {
  return `/${p.route}/${p.slug}`;
}
