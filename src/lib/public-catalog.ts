import type { Product } from "./types";
/** Public merchandising data only; never serialize private ranking inputs or warehouse SKU. */
export function publicProduct(product: Product): Product {
  const { demandScore, sortRank, salesCount, autoBestSeller, ...publicFields } = product;
  void demandScore; void sortRank; void salesCount; void autoBestSeller;
  return { ...publicFields, variants: product.variants.map(({ sku, ...variant }) => { void sku; return variant; }) };
}
