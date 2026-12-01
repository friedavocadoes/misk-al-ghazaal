import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getProduct, getProducts } from '@/lib/commerce';
import { locales } from '@/lib/i18n';
import { resolveLocale, alternates } from '@/lib/page';
import { ProductPage } from '@/components/pdp/product-page';

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return locales.flatMap((locale) => getProducts().filter((p) => p.route === 'originales').map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { t, locale } = await resolveLocale(params);
  const p = getProduct(slug);
  if (!p || p.route !== 'originales') return {};
  return {
    title: p.name,
    description: p.description ?? t.product.draftDescription[p.category],
    alternates: alternates(`/originales/${p.slug}`, locale),
    openGraph: { images: p.images.slice(0, 1) },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { t, locale } = await resolveLocale(params);
  const p = getProduct(slug);
  if (!p || p.route !== 'originales') notFound();
  return <ProductPage product={p} t={t} locale={locale} />;
}
