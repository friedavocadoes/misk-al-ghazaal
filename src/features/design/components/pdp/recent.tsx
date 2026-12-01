"use client";
import { useEffect, useState } from "react";
import { useRecent } from "@/features/design/lib/cart";
import { useCatalog } from "@/features/design/components/runtime";
import { useLocale } from "../providers";
import { ProductCard } from "../product-card";

export function RecentlyViewed({ exclude }: { exclude: string }) {
  const { getProduct } = useCatalog();
  const { t } = useLocale();
  const slugs = useRecent((s) => s.slugs);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const items = slugs
    .filter((s) => s !== exclude)
    .map((slug) => getProduct(slug))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .slice(0, 4);
  if (!mounted || !items.length) return null;
  return (
    <section className="section-sm container">
      <h2 className="h2" style={{ marginBottom: 32 }}>
        {t.product.recent}
      </h2>
      <div className="grid-products">
        {items.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </section>
  );
}
