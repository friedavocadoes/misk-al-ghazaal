import { storefrontProductPath } from "@/lib/product-path";
import { getSitemapOrigin } from "@/lib/site-url";
import { ProductExtras } from "./components/product-extras";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { ProductSelection } from "@/components/product/ProductSelection";
import { ProductView } from "@/components/analytics/ProductView";
import {
  getProductBySlug,
  getPublicCoupons,
  getRelatedProducts,
} from "@/lib/store";
import { getPageSeo, productJsonLd } from "@/lib/seo";
import { SeoJsonLd } from "@/components/blocks/SeoJsonLd";
import { FindInStore } from "@/components/product/FindInStore";
import {
  AboutShort,
  NotesBrief,
  DetailedNotes,
  RitualSection,
  ReviewsSection,
  LineupRow,
} from "@/components/blocks/ProductSections";
import { NoteGlyph } from "@/components/ui/note-glyphs";
import { NoteTooltip } from "@/components/product/NoteTooltip";
import { tx } from "@/lib/i18n";
import { toDesignProduct } from "./lib/catalog";
import { getDict } from "./lib/i18n";
import { BuyBox } from "./components/pdp/buy-box";
import { DesignVariantGallery } from "./components/pdp/variant-gallery";
import { RecentlyViewed } from "./components/pdp/recent";
import { ProductCard } from "./components/product-card";
import { getStorefrontSettings } from "@/lib/storefront-settings";
export async function DesignProductPage({
  slug,
  locale,
}: {
  slug: string;
  locale: "en" | "ar";
}) {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [coupons, seo, related, settings] = await Promise.all([
    getPublicCoupons(),
    getPageSeo("product", slug),
    getRelatedProducts(slug, 4),
    getStorefrontSettings(),
  ]);
  const p = toDesignProduct(product, locale);
  const t = getDict(locale);
  return (
    <>
      <SeoJsonLd
        blocks={productJsonLd(product, seo, locale, getSitemapOrigin()).map(
          (block) =>
            block["@type"] === "Product"
              ? {
                  ...block,
                  offers: {
                    ...(block.offers as Record<string, unknown>),
                    url: `${getSitemapOrigin()}${locale === "ar" ? "/ar" : ""}${storefrontProductPath(product)}`,
                  },
                }
              : block,
        )}
      />
      <ProductView slug={slug} title={product.title} price={p.price} />
      <nav
        className="container small muted"
        aria-label="Breadcrumb"
        style={{ paddingTop: 24 }}
      >
        <Link href="/">{t.common.home}</Link> /{" "}
        <Link href={`/shop/${p.category}`}>
          {t.categories[p.category].title}
        </Link>{" "}
        / <span aria-current="page">{p.name}</span>
      </nav>
      <ProductSelection product={product}>
        <div className="container pdp">
          <DesignVariantGallery product={product} />
          <div className="pdp-info">
            <div>
              <p className="eyebrow">
                {locale === "ar"
                  ? product.lineupTitleAr || product.lineupTitle
                  : product.lineupTitle}
              </p>
              <h1 className="pdp-title">
                {tx(
                  seo?.h1 || product.title,
                  seo?.h1Ar || product.titleAr,
                  locale,
                )}
              </h1>
              <p className="muted" style={{ margin: "10px 0 0" }}>
                {p.concentration}
                {p.size ? ` · ${p.size}` : ""}
              </p>
            </div>
            <BuyBox product={p} coupons={coupons} />
            {p.description && (
              <p className="lead" style={{ fontSize: 22 }}>
                {p.description}
              </p>
            )}
            {!!product.notes.length && (
              <div className="brief-notes">
                {(["top", "heart", "base"] as const).map((k) => (
                  <div key={k}>
                    <h3>{t.product[k]}</h3>
                    <ul>
                      {product.notes
                        .filter((n) => n.kind === k)
                        .map((n) => (
                          <li key={n.id}>
                            <NoteTooltip note={n} locale={locale}>
                              <NoteGlyph glyph={n.glyph} className="size-8" />
                              <span>{tx(n.name, n.nameAr, locale)}</span>
                            </NoteTooltip>
                          </li>
                        ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
            <div className="accordion">
              <details open>
                <summary>{t.product.notes}</summary>
                <div className="acc-body">
                  <ol className="acc-notes">
                    {(["top", "heart", "base"] as const).map((k) => (
                      <li className="acc-note" key={k}>
                        <strong>{t.product[k]}</strong>
                        <span>{p.notes?.[k].join(" · ") || "—"}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
              <details>
                <summary>{t.product.details}</summary>
                <div
                  className="acc-body"
                  dangerouslySetInnerHTML={{
                    __html: tx(
                      product.descriptionHtml,
                      product.descriptionAr,
                      locale,
                    ),
                  }}
                />
              </details>
              {settings.showDeliveryPromise && (
                <details>
                  <summary>{t.product.shippingReturns}</summary>
                  <div className="acc-body">
                    {locale === "ar"
                      ? settings.deliveryTextAr
                      : settings.deliveryText}{" "}
                    ·{" "}
                    {locale === "ar"
                      ? settings.returnsTextAr
                      : settings.returnsText}
                  </div>
                </details>
              )}
            </div>
          </div>
        </div>
      </ProductSelection>
      <ProductExtras product={p} />
      <div className="pdp-detail-sections">
        <AboutShort product={product} locale={locale} />
        <NotesBrief product={product} locale={locale} />
        <DetailedNotes product={product} locale={locale} />
        <Suspense fallback={null}>
          <FindInStore productId={product.id} locale={locale} />
        </Suspense>
        <Suspense fallback={null}>
          <RitualSection product={product} locale={locale} />
        </Suspense>
        <Suspense fallback={null}>
          <ReviewsSection product={product} locale={locale} />
        </Suspense>
        <Suspense fallback={null}>
          <LineupRow product={product} locale={locale} />
        </Suspense>
      </div>
      {!!related.length && (
        <section className="section-sm container">
          <h2 className="h2" style={{ marginBottom: 32 }}>
            {t.product.related}
          </h2>
          <div className="grid-products">
            {related.map((r, i) => (
              <ProductCard key={r.id} product={toDesignProduct(r, locale, i)} />
            ))}
          </div>
        </section>
      )}
      {settings.features.recentlyViewed && <RecentlyViewed exclude={slug} />}
    </>
  );
}
