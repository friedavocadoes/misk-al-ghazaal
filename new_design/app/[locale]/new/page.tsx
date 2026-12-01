import { resolveLocale, alternates } from '@/lib/page';
import { getProducts } from '@/lib/commerce';
import { Listing } from '@/components/listing';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.newIn.title, alternates: alternates('/new', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <>
      <header className="container page-head">
        <h1 className="h1">{t.more.newIn.title}</h1>
        <p className="lead muted">{t.more.newIn.lead}</p>
      </header>
      <Listing products={getProducts()} init={{ sort: 'newest' }} />
    </>
  );
}
