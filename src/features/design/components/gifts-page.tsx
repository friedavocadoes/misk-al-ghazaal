"use client";
import { Link } from "@/i18n/navigation";
import { useLocale } from "./providers";
import { useCatalog } from "./runtime";
import { ProductCard } from "./product-card";
import { Reveal } from "./motion/reveal";
import { SplitHeading } from "./motion/split-heading";
export function GiftsPage() {
  const { t } = useLocale();
  const { products, settings } = useCatalog();
  const bands = (["under-100", "100-150", "over-150"] as const).map((k) => ({
    k,
    items: products
      .filter(
        (p) =>
          p.inStock &&
          (k === "under-100"
            ? p.price < 100
            : k === "100-150"
              ? p.price >= 100 && p.price <= 150
              : p.price > 150),
      )
      .slice(0, 4),
  }));
  return (
    <>
      <section className="section champagne">
        <div className="container-text center">
          <p className="eyebrow">{t.home.giftsEyebrow}</p>
          <SplitHeading as="h1" className="h1" onScroll={false}>
            {t.home.giftsTitle}
          </SplitHeading>
          <p className="lead" style={{ marginTop: 16 }}>
            {settings.features.giftWrap ? t.pages.giftsLead : t.home.bestLine}
          </p>
          {settings.features.giftWrap && (
            <Link href="/gift-wrap" className="btn btn-secondary">
              Gift wrapping
            </Link>
          )}
        </div>
      </section>
      {bands.map((b) => (
        <section className="section-sm container" key={b.k}>
          <div className="section-head">
            <h2 className="h2">{t.shop.prices[b.k]}</h2>
            <Link href={`/shop?price=${b.k}`} className="link">
              {t.nav.shopAll}
            </Link>
          </div>
          <Reveal className="grid-products">
            {b.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </Reveal>
        </section>
      ))}
    </>
  );
}
