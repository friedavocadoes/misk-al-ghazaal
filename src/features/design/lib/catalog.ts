import type { Product as SourceProduct } from "@/lib/types";
import { publicProduct } from "@/lib/public-catalog";
import type { Product } from "./commerce/types";
import { createSearchIndex, searchDocument } from "@/lib/search-index";
import { tx } from "@/lib/i18n";
import {
  productAvailable,
  defaultVariant,
  variantImages,
} from "@/lib/product-options";

export function toDesignProduct(
  source: SourceProduct,
  locale: "en" | "ar",
  rank = 0,
  variantId?: string,
): Product {
  const variant =
    source.variants.find((v) => v.id === variantId) ?? defaultVariant(source);
  const categories = source.categorySlugs.join(" ");
  const category = /bakhoor|dukhoon|incense|mubakhar/.test(categories)
    ? "bakhoor"
    : /body-spray/.test(categories)
      ? "body-spray"
      : /oud|arabic-fragrance/.test(categories)
        ? "oud"
        : "perfumes";
  const line =
    (["originales", "noorjes", "gazaal"] as const).find(
      (k) => source.lineupSlug === k,
    ) ?? null;
  const him = source.categorySlugs.includes("for-him"),
    her = source.categorySlugs.includes("for-her");
  const profile = source.pdpContent;
  const longevity = Number(profile?.longevity),
    projection = Number(profile?.projection);
  return {
    id: source.id,
    slug: source.slug,
    route: line === "originales" ? "originales" : "product",
    name: variant?.nameOverride ?? tx(source.title, source.titleAr, locale),
    category,
    line,
    gender: him && !her ? "men" : her && !him ? "women" : "unisex",
    concentration: variant?.concentration ?? "",
    size: variant?.capacityMl
      ? `${variant.capacityMl} ml`
      : (variant?.title ?? null),
    price: variant?.price ?? source.price,
    originalPrice: source.compareAtPrice ?? null,
    currency: "AED",
    images: variantImages(source, variant),
    inStock: source.isActive !== false && productAvailable(source),
    notes: source.notes.length
      ? (Object.fromEntries(
          (["top", "heart", "base"] as const).map((k) => [
            k,
            source.notes
              .filter((n) => n.kind === k)
              .map((n) => tx(n.name, n.nameAr, locale)),
          ]),
        ) as unknown as Product["notes"])
      : null,
    rating: source.rating || null,
    reviewCount: source.reviewCount,
    description: tx(source.shortDesc ?? "", source.shortDescAr, locale) || null,
    bestSellerRank: rank + 1,
    source: publicProduct(source),
    variantId: variant?.id,
    profile:
      longevity >= 1 && longevity <= 5 && projection >= 1 && projection <= 5
        ? ({ longevity, projection } as NonNullable<Product["profile"]>)
        : null,
    pairsWith: profile?.pairs_with
      ?.split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
export function catalogFunctions(products: Product[]) {
  const engine = createSearchIndex(
    products.map((p) => searchDocument(p.source)),
  );
  const getProduct = (slug: string, variantId?: string) => {
    const p = products.find((p) => p.slug === slug);
    return p && variantId
      ? toDesignProduct(
          p.source,
          p.locale ?? "en",
          (p.bestSellerRank ?? 1) - 1,
          variantId,
        )
      : p;
  };
  return {
    products,
    getProducts: () => products,
    getProduct,
    getByCategory: (c: string) => products.filter((p) => p.category === c),
    getByLine: (line: string) =>
      products.filter((p) =>
        line === "misk-al-gazaal"
          ? !p.source.lineupSlug
          : p.source.lineupSlug === line,
      ),
    getBestSellers: (limit = 8) => products.slice(0, limit),
    getRelated: (p: Product, limit = 4) =>
      products
        .filter((x) => x.slug !== p.slug && x.category === p.category)
        .slice(0, limit),
    getRitualPartner: (p: Product) =>
      products.find(
        (x) =>
          x.slug !== p.slug &&
          x.source.ritualId &&
          x.source.ritualId === p.source.ritualId &&
          x.inStock,
      ),
    searchProducts: (q: string) => {
      const found = engine.search(q.trim());
      const byId = new Map(products.map((p) => [p.id, p]));
      return found.flatMap((hit) => byId.get(hit.id) ?? []);
    },
  };
}
