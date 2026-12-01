"use client";
import { useCatalog } from "./runtime";
import { useLocale } from "./providers";
import type { Product } from "../lib/commerce/types";
import { ScentProfile } from "./pdp/scent-profile";
import { ProductCard } from "./product-card";
import { Reveal } from "./motion/reveal";
export function ProductExtras({ product: p }: { product: Product }) {
  const { settings, getProduct } = useCatalog(),
    { t } = useLocale();
  const pairs = (p.pairsWith ?? []).flatMap((slug) => getProduct(slug) ?? []);
  return (
    <>
      {settings.features.scentProfile && p.profile && (
        <section className="section-sm container">
          <ScentProfile profile={p.profile} />
        </section>
      )}
      {settings.features.pairings && pairs.length > 0 && (
        <section className="section-sm container">
          <h2 className="h2">{t.ux.pairsTitle}</h2>
          <p className="muted">{t.ux.pairsLine}</p>
          <Reveal className="grid-products">
            {pairs.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Reveal>
        </section>
      )}
    </>
  );
}
