import { resolveLocale, alternates } from '@/lib/page';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { allStores } from '@/data/stores';
import { StoreBooking } from '@/components/more-pages';
type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  const { slug } = await params;
  const store = allStores().find((s) => s.slug === slug);
  return { title: store ? store.name[locale] : t.pages.storesTitle, alternates: alternates(`/stores/${slug}`, locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  const { slug } = await params;
  const store = allStores().find((s) => s.slug === slug);
  if (!store) notFound();
  return (
    <div className="container section-sm store-detail">
      <div>
        <Link href={href('/stores')} className="link small">← {t.more.store.all}</Link>
        <h1 className="h1" style={{ marginTop: 16 }}>{store.name[locale]}</h1>
        <p className="lead muted">{store.address[locale]}</p>
        <div className="summary-box store-info">
          {store.hours && (<>
          <h2 className="eyebrow" style={{ margin: 0 }}>{t.more.store.hours}</h2>
          <dl className="hours">
            <dt>{t.more.store.days[0]}</dt><dd dir="ltr">{store.hours[0]}</dd>
            <dt>{t.more.store.days[1]}</dt><dd dir="ltr">{store.hours[1]}</dd>
          </dl>
          </>)}
          <div className="row-actions">
            <a className="btn btn-primary" href={store.mapUrl} target="_blank" rel="noopener noreferrer">{t.more.store.directions}</a>
            <a className="btn btn-secondary" href={`tel:${store.phone.replace(/\s/g, '')}`}>{t.more.store.call}</a>
          </div>
        </div>
      </div>
      <StoreBooking />
    </div>
  );
}
