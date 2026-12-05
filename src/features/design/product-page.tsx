import { NotesLink } from "@/components/product/NotesLink";
import { ProductMetadata } from "@/components/product/ProductMetadata";
import { storefrontProductPath } from "@/lib/product-path";
import { publicProduct } from "@/lib/public-catalog";
import { cleanBlog } from "@/lib/blogs";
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
  NotesBrief,
  DetailedNotes,
  RitualSection,
  ReviewsSection,
  LineupRow,
} from "@/components/blocks/ProductSections";
import { NoteGlyph } from "@/components/ui/note-glyphs";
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
  const storedProduct = await getProductBySlug(slug);
  if (!storedProduct) notFound();
  const product = publicProduct(storedProduct);
  const [coupons, seo, related, settings] = await Promise.all([
    getPublicCoupons(),
    getPageSeo("product", slug),
    getRelatedProducts(slug, 4),
    getStorefrontSettings(),
  ]);
  const p = toDesignProduct(product, locale);
  const t = getDict(locale);
  return (
    <div className="maison-product-page">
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
              <ProductMetadata product={product} locale={locale} />
            </div>
            {!!product.notes.length && (
              <div className="pdp-note-preview">
                <ul>
                  {(["top", "heart", "base"] as const).map((kind) => {
                    const note = product.notes.find((n) => n.kind === kind);
                    return note ? (
                      <li key={kind}>
                        <span>
                          <NoteGlyph glyph={note.glyph} className="size-6" />
                          <span>{tx(note.name, note.nameAr, locale)}</span>
                        </span>
                      </li>
                    ) : null;
                  })}
                </ul>
                <NotesLink
                  label={
                    locale === "ar"
                      ? "استكشف النوتات بالتفصيل"
                      : "Explore the detailed notes"
                  }
                />
              </div>
            )}
            <BuyBox product={p} coupons={coupons} />
            {p.description && (
              <p className="lead" style={{ fontSize: 22 }}>
                {p.description}
              </p>
            )}
            <div className="accordion">
              {(!!product.notes.length ||
                product.notesImageDesktop ||
                product.notesImageMobile) && (
                <details id="detailed-notes">
                  <summary>
                    {locale === "ar" ? "النوتات العطرية" : "Fragrance notes"}
                  </summary>
                  <div className="acc-body pdp-notes-accordion">
                    <NotesBrief product={product} locale={locale} compact />
                    {(product.notesImageDesktop ||
                      product.notesImageMobile) && (
                      <DetailedNotes
                        product={product}
                        locale={locale}
                        id="notes-artwork"
                      />
                    )}
                  </div>
                </details>
              )}
              <Suspense fallback={null}>
                <FindInStore productId={product.id} locale={locale} accordion />
              </Suspense>
              <details>
                <summary>{t.product.details}</summary>
                <div
                  className="acc-body"
                  dangerouslySetInnerHTML={{
                    __html: cleanBlog(
                      tx(
                        product.descriptionHtml,
                        product.descriptionAr,
                        locale,
                      ),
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
        <Suspense fallback={null}>
          <RitualSection product={product} locale={locale} />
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
      <div className="pdp-detail-sections pdp-review-section">
        <Suspense fallback={null}>
          <ReviewsSection product={product} locale={locale} />
        </Suspense>
      </div>
      {settings.features.recentlyViewed && <RecentlyViewed exclude={slug} />}
    </div>
  );
}
