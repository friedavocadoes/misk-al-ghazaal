import { redirect } from "@/i18n/navigation";
import { isOriginales, originalesPath } from "@/lib/product-path";
import { designMetadata } from "@/features/design/lib/meta";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getProductBySlug, getProducts } from "@/lib/store";
import { getPageSeo, seoMetadata, stripHtml } from "@/lib/seo";
import { toLocale, tx } from "@/lib/i18n";
// Standard products use the compact notes presentation; Originales enters its own capsule.
import { DesignProductPage } from "@/features/design/product-page";
export async function generateStaticParams() {
  const all = await getProducts();
  return all.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(
  props: PageProps<"/[locale]/product/[slug]">,
): Promise<Metadata> {
  const { slug, locale: rawLocale } = await props.params;
  const locale = toLocale(rawLocale);
  const [product, seo] = await Promise.all([
    getProductBySlug(slug),
    getPageSeo("product", slug),
  ]);
  if (!product) return {};
  const title = tx(product.title, product.titleAr, locale);
  return designMetadata(
    locale,
    isOriginales(product) ? originalesPath(product) : `/product/${slug}`,
    `${title} — Misk Al Gazaal`,
    product.shortDesc ?? stripHtml(product.descriptionHtml).slice(0, 160),
    "product",
    slug,
  );
}

export default async function Page(
  props: PageProps<"/[locale]/product/[slug]">,
) {
  const { slug, locale: raw } = await props.params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const product = await getProductBySlug(slug);
  if (product && isOriginales(product))
    redirect({ href: originalesPath(product), locale });
  return <DesignProductPage slug={slug} locale={locale} />;
}
