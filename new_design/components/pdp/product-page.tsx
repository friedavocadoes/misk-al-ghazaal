import Image from 'next/image';
import Link from 'next/link';
import type { Product } from '@/lib/commerce/types';
import type { Dict, Locale } from '@/lib/i18n';
import { lh } from '@/lib/i18n';
import { money } from '@/lib/format';
import { config } from '@/lib/config';
import { getRelated, getRitualPartner, getProduct } from '@/lib/commerce';
import { Gallery } from './gallery';
import { BuyBox } from './buy-box';
import { HowToUse } from './how-to-use';
import { RecentlyViewed } from './recent';
import { ProductCard } from '../product-card';
import { productHref } from '@/lib/commerce/href';
import { AddToBag } from '../add-to-bag';
import { Reveal } from '../motion/reveal';
import { TrackViewItem } from '../analytics';
import { ScentProfile } from './scent-profile';
import { productNotes, categoryNotes } from '@/data/notes';

function fill(s: string, v: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
}

export function ProductPage({ product: p, t, locale }: { product: Product; t: Dict; locale: Locale }) {
  const related = getRelated(p);
  const partner = getRitualPartner(p);
  const isBakhoor = p.category === 'bakhoor';
  const description = p.description ?? t.product.draftDescription[p.category];
  const notes = isBakhoor ? null : p.notes ?? productNotes[p.slug] ?? categoryNotes[p.category as Exclude<typeof p.category, 'bakhoor'>] ?? null; // category notes stand in until real notes are added (owner, 1 Dec)
  const pairs = (p.pairsWith ?? []).flatMap((s) => getProduct(s) ?? []);
  const notesDraft = !p.notes && !productNotes[p.slug];
  const lineName = p.line ? t.lines[p.line] : t.categories[p.category].title;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: p.images,
    brand: { '@type': 'Brand', name: 'Misk Al Gazaal' },
    category: t.categories[p.category].title,
    offers: {
      '@type': 'Offer',
      url: `${config.siteUrl}${lh(locale, productHref(p))}`,
      priceCurrency: 'AED',
      price: p.price,
      availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(p.rating && p.reviewCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount } } : {}),
  };

  return (
    <>
      <TrackViewItem product={p} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="container small muted" style={{ paddingTop: 24 }}>
        <a href={lh(locale, '/')}>{t.common.home}</a> / <a href={lh(locale, `/shop/${p.category}`)}>{t.categories[p.category].title}</a> / <span aria-current="page">{p.name}</span>
      </nav>

      <div className="container pdp">
        <Gallery images={p.images} name={p.name} />
        <div className="pdp-info">
          <div>
            <p className="eyebrow">{lineName}</p>
            <h1 className="pdp-title">{p.name}</h1>
            <p className="muted" style={{ margin: '10px 0 0' }}>
              {t.concentrations[p.concentration] ?? p.concentration}
              {p.size ? ` · ${p.size}` : ''} · {t.gender[p.gender]}
            </p>
          </div>
          <BuyBox product={p} />
          <p className="lead" style={{ fontSize: 22 }}>
            {description}
            {!p.description && <span className="draft-flag">{t.common.draft}</span>}
          </p>


          <div className="accordion">
            {/* Fragrance notes live in the accordion, open by default (owner, 27 Nov) */}
            {notes && (
              <details open>
                <summary>
                  {t.product.notes}
                  {notesDraft && config.showDrafts && <span className="draft-flag">{t.common.draft}</span>}
                </summary>
                <div className="acc-body">
                  <ol className="acc-notes">
                    {(['top', 'heart', 'base'] as const).map((k) => (
                      <li key={k} className="acc-note">
                        <span className="acc-note-head">
                          <strong>{t.product[k]}</strong>
                          <span className="muted">{t.product[`${k}When` as const]}</span>
                        </span>
                        <span className="acc-note-list">{notes[k].join(' · ')}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </details>
            )}
            {p.profile && (['longevity', 'projection'] as const).map((k) => (
              <details key={k}>
                <summary>
                  {t.ux[k]}
                  {p.demo && <span className="draft-flag">{t.ux.demo}</span>}
                </summary>
                <div className="acc-body"><ScentProfile profile={p.profile!} demo={p.demo} bare only={k} /></div>
              </details>
            ))}
            <details>
              <summary>{t.product.details}</summary>
              <div className="acc-body">
                {t.concentrations[p.concentration] ?? p.concentration}{p.size ? `, ${p.size}` : ''}. {t.categories[p.category].line}
              </div>
            </details>
            <details>
              <summary>{t.product.shippingReturns}</summary>
              <div className="acc-body">{t.product.delivery}. {t.product.returns}.</div>
            </details>
          </div>
        </div>
      </div>


      {pairs.length > 0 && (
        <section className="section-sm container" aria-labelledby="pairs-title">
          <div className="section-head">
            <div>
              <h2 id="pairs-title" className="h2">
                {t.ux.pairsTitle}
                {p.demo && <span className="draft-flag">{t.ux.demo}</span>}
              </h2>
              <p className="muted" style={{ marginTop: 8 }}>{t.ux.pairsLine}</p>
            </div>
          </div>
          <Reveal className="grid-products">{pairs.map((r) => <ProductCard key={r.slug} product={r} />)}</Reveal>
        </section>
      )}

      {isBakhoor && (
        <section className="section-sm">
          <div className="container-text">
            <h2 className="h2" style={{ marginBottom: 40 }}>{t.product.howToUse}</h2>
            <HowToUse />
          </div>
        </section>
      )}

      {partner && (
        <section className="section-sm container">
          <div className="ritual-bundle">
            <div className="rb-head">
              <p className="eyebrow">{t.home.ritualEyebrow}</p>
              <h2 className="h2">{t.product.ritual}</h2>
            </div>
            <div className="rb-items">
              {[p, partner].map((item, i) => (
                <div key={item.slug} className="rb-item-wrap">
                  {i === 1 && <span className="rb-plus" aria-hidden="true">+</span>}
                  <a href={lh(locale, productHref(item))} className="rb-item">
                    <span className="rb-media">
                      {item.images[0] && <Image src={item.images[0]} alt={item.name} fill sizes="(min-width: 900px) 22vw, 40vw" />}
                    </span>
                    <span className="rb-meta">{t.concentrations[item.concentration] ?? item.concentration}</span>
                    <span className="rb-name">{item.name}</span>
                    <span className="rb-price">{money(item.price, locale)}</span>
                  </a>
                </div>
              ))}
            </div>
            <div className="rb-buy">
              <AddToBag slug={p.slug} extraSlugs={[partner.slug]} label={fill(t.product.addBoth, { amount: money(p.price + partner.price, locale) })} />
            </div>
          </div>
        </section>
      )}

      {/* INTEGRATION POINT: load real reviews here. No reviews are invented; the section stays hidden until a product has some. */}
      {p.reviewCount > 0 && (
        <section className="section-sm container" aria-labelledby="reviews-title">
          <h2 id="reviews-title" className="h2">{t.product.reviews}</h2>
        </section>
      )}

      {related.length > 0 && (
        <section className="section-sm container">
          <h2 className="h2" style={{ marginBottom: 32 }}>{t.product.related}</h2>
          <Reveal className="grid-products">
            {related.map((r) => <ProductCard key={r.slug} product={r} />)}
          </Reveal>
        </section>
      )}
      <RecentlyViewed exclude={p.slug} />
      <div style={{ height: 40 }} />
    </>
  );
}
