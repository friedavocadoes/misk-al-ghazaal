import { resolveLocale, alternates } from '@/lib/page';
import { getProducts } from '@/lib/commerce';
import { Listing } from '@/components/listing';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.offers.title, alternates: alternates('/offers', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <>
      <header className="container page-head">
        <h1 className="h1">{t.more.offers.title}</h1>
        <p className="lead muted">{t.more.offers.lead}</p>
      </header>
      <Listing products={getProducts().filter((p) => p.originalPrice && p.originalPrice > p.price).sort((a, b) => (b.originalPrice! - b.price) / b.originalPrice! - (a.originalPrice! - a.price) / a.originalPrice!)} init={{}} />
    </>
  );
}
