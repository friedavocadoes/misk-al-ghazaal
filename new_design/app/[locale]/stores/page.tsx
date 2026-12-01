import Link from 'next/link';
import { allStores } from '@/data/stores';
import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { config } from '@/lib/config';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.pages.storesTitle, alternates: alternates('/stores', locale) };
}

/** 7hink: store-locator-mapbox. Map embed goes here once store coordinates are supplied. */
export default async function Stores({ params }: LocaleParams) {
  const { t, locale, href } = await resolveLocale(params);
  const stores = allStores();
  return (
    <div className="container section-sm">
      <h1 className="h1">{t.pages.storesTitle}</h1>
      <p className="lead muted" style={{ margin: '16px 0 48px' }}>{t.pages.storesLead}</p>
      {stores.length === 0 ? (
        <div className="summary-box" style={{ display: 'grid', gap: 16, justifyItems: 'start' }}>
          <p style={{ margin: 0 }}>{t.pages.storesEmpty}</p>
          <a className="btn btn-primary" href={`https://wa.me/${config.whatsappNumber}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      ) : (
        <div className="cards-3">
          {stores.map((s) => (
            <div key={s.slug} className="article-card">
              <h2 className="h3"><Link href={href(`/stores/${s.slug}`)}>{s.name[locale]}</Link></h2>
              <p className="muted" style={{ margin: 0 }}>{s.address[locale]}</p>
              {s.hours && <p style={{ margin: 0 }} dir="ltr">{s.hours[0]}</p>}
              <a className="link" href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a>
              <Link className="btn btn-secondary btn-sm" href={href(`/stores/${s.slug}`)}>{t.more.store.bookTitle}</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
