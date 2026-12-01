import { resolveLocale, alternates } from '@/lib/page';
import { getProducts } from '@/lib/commerce';
import { fmt } from '@/lib/format';
import { Listing } from '@/components/listing';
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.search.title, robots: { index: false, follow: true } };
}

export default async function Page({ params, searchParams }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  const sp = await searchParams;
  const q = sp.q ?? '';
  return (
    <>
      <header className="container page-head">
        <p className="eyebrow">{t.more.search.title}</p>
        <h1 className="h1">{q ? fmt(t.more.search.resultsFor, { q }) : t.more.search.title}</h1>
      </header>
      <Listing products={getProducts()} init={{ q, sort: sp.sort }} />
    </>
  );
}
