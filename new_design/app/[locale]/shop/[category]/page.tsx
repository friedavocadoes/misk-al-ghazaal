import { notFound } from 'next/navigation';
import { categories, getByCategory } from '@/lib/commerce';
import type { Category } from '@/lib/commerce/types';
import { resolveLocale, alternates } from '@/lib/page';
import { locales } from '@/lib/i18n';
import { Listing } from '@/components/listing';
import { SplitHeading } from '@/components/motion/split-heading';

type Props = { params: Promise<{ locale: string; category: string }>; searchParams: Promise<Record<string, string | undefined>> };

export function generateStaticParams() {
  return locales.flatMap((locale) => categories.map((category) => ({ locale, category })));
}

export async function generateMetadata({ params }: Props) {
  const { category } = await params;
  const { t, locale } = await resolveLocale(params);
  if (!categories.includes(category as Category)) return {};
  const c = t.categories[category as Category];
  return { title: c.title, description: c.line, alternates: alternates(`/shop/${category}`, locale) };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params;
  const { t } = await resolveLocale(params);
  if (!categories.includes(category as Category)) notFound();
  const c = t.categories[category as Category];
  const sp = await searchParams;
  return (
    <>
      <header className="container page-head" data-theme="light">
        <p className="eyebrow">{t.brand}</p>
        <SplitHeading as="h1" className="h1" onScroll={false}>{c.title}</SplitHeading>
        <p className="lead muted" style={{ marginTop: 16, maxWidth: 640 }}>{c.line}</p>
      </header>
      <Listing products={getByCategory(category)} init={{ sort: sp.sort, gender: sp.gender, price: sp.price }} lockCategory />
    </>
  );
}
