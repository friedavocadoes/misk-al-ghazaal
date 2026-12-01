import Link from 'next/link';
import { getProducts, getProduct } from '@/lib/commerce';
import { getActiveCampaign } from '@/lib/campaigns';
import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { ProductCard } from '@/components/product-card';
import { Reveal } from '@/components/motion/reveal';
import { SplitHeading } from '@/components/motion/split-heading';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.pages.giftsTitle, description: t.pages.giftsLead, alternates: alternates('/gifts', locale) };
}

export default async function Gifts({ params }: LocaleParams) {
  const { t, href, locale } = await resolveLocale(params);
  const edit = getActiveCampaign()?.giftEdit;
  const editItems = edit ? edit.slugs.flatMap((s) => getProduct(s) ?? []) : [];
  const all = getProducts();
  const bands = [
    { k: 'under-100' as const, items: all.filter((p) => p.price < 100).slice(0, 4) },
    { k: '100-150' as const, items: all.filter((p) => p.price >= 100 && p.price <= 150).slice(0, 4) },
    { k: 'over-150' as const, items: all.filter((p) => p.price > 150).slice(0, 4) },
  ];
  return (
    <>
      <section className="section champagne">
        <div className="container-text center">
          <p className="eyebrow">{t.home.giftsEyebrow}</p>
          <SplitHeading as="h1" className="h1" onScroll={false}>{t.home.giftsTitle}</SplitHeading>
          <p className="lead" style={{ marginTop: 16 }}>{t.pages.giftsLead}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 32 }}>
            {t.pages.giftsServices.map((s) => <span key={s} className="chip">{s}</span>)}
          </div>
        </div>
      </section>
      {edit && editItems.length > 0 && (
        <section className="section-sm container" aria-labelledby="campaign-edit">
          <div className="section-head">
            <div>
              <p className="eyebrow">{edit.eyebrow[locale]}</p>
              <h2 id="campaign-edit" className="h2">{edit.title[locale]}</h2>
              <p className="lead" style={{ marginTop: 12 }}>{edit.line[locale]}</p>
            </div>
          </div>
          <Reveal className="grid-products">{editItems.map((p) => <ProductCard key={p.slug} product={p} />)}</Reveal>
        </section>
      )}
      {bands.map((b) => (
        <section key={b.k} className="section-sm container">
          <div className="section-head">
            <h2 className="h2">{t.shop.prices[b.k]}</h2>
            <Link href={href(`/shop?price=${b.k}`)} className="link">{t.nav.shopAll} <span className="dir-arrow" aria-hidden="true">→</span></Link>
          </div>
          <Reveal className="grid-products">{b.items.map((p) => <ProductCard key={p.slug} product={p} />)}</Reveal>
        </section>
      ))}
    </>
  );
}
