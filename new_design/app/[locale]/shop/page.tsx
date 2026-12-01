import Link from 'next/link';
import { lh } from '@/lib/i18n';
import { getProducts } from '@/lib/commerce';
import { resolveLocale, alternates } from '@/lib/page';
import { Listing } from '@/components/listing';
import { SplitHeading } from '@/components/motion/split-heading';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.shop.all, alternates: alternates('/shop', locale) };
}

export default async function Shop({ params, searchParams }: Props) {
  const { t, locale } = await resolveLocale(params);
  const sp = await searchParams;
  return (
    <>
      <header className="container page-head">
        <SplitHeading as="h1" className="h1" onScroll={false}>{t.shop.all}</SplitHeading>
        <p className="finder-prompt">{t.finder.prompt} <Link href={lh(locale, '/scent-finder')} className="link">{t.finder.nav} <span className="dir-arrow" aria-hidden="true">→</span></Link></p>
      </header>
      <Listing products={getProducts()} init={{ sort: sp.sort, gender: sp.gender, price: sp.price, family: sp.family, category: sp.category, q: sp.q }} />
    </>
  );
}
