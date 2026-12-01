import Image from 'next/image';
import Link from 'next/link';
import { getBestSellers, getByCategory, getByLine, getProduct, getProducts } from '@/lib/commerce';
import { config } from '@/lib/config';
import { money } from '@/lib/format';
import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { HeroSlides } from '@/components/home/hero-slides';
import { heroSlides } from '@/data/hero';
import { getActiveCampaign } from '@/lib/campaigns';
import { Ritual } from '@/components/home/ritual';
import { Carousel } from '@/components/home/carousel';
import { ProductCard } from '@/components/product-card';
import { Reveal } from '@/components/motion/reveal';
import { SplitHeading } from '@/components/motion/split-heading';
import { HighlightText } from '@/components/motion/highlight-text';
import { LinesStack } from '@/components/home/lines-stack';

function fmt(t: string, v: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
}

export async function generateMetadata({ params }: LocaleParams) {
  const { locale } = await resolveLocale(params);
  return { alternates: alternates('/', locale) };
}

function campaignSlides() {
  const c = getActiveCampaign();
  return c?.heroSlide ? [c.heroSlide, ...heroSlides] : heroSlides;
}

export default async function Home({ params }: LocaleParams) {
  const { t, href, locale } = await resolveLocale(params);
  const best = getBestSellers(8);
  const ritual = config.ritualSlugs.map((s) => getProduct(s)).filter((p): p is NonNullable<typeof p> => !!p);
  const catPick: Record<string, string> = { perfumes: 'the-legend-eau-de-parfum-100ml-unisex', musk: 'golden-musk-100ml-unisex', oud: 'amber-oud-100ml-unisex', bakhoor: 'al-aqeedha-from-misk-al-ghazal-best-bakhoor' };
  const catImage = (c: string) => (getProduct(catPick[c]) ?? getByCategory(c)[0])?.images[0];
  // Shop by series: the four perfume lines, then bakhoor
  const seriesPick: Record<string, string> = { gazaal: 'gazaal-chancellor-edp-100ml', noorjes: 'noorjes-luxury-star-times-edp-100ml', 'misk-al-gazaal': 'the-legend-eau-de-parfum-100ml-unisex', originales: 'originales-sultanic' };
  // Note: Originales has no packshot on white yet, so its tile uses the styled photo (a reshoot is on the photography list).
  // Our lines use the same hero bottle as their series tile (not simply the first product, which may be a cropped box shot)
  const lines = (['gazaal', 'noorjes', 'misk-al-gazaal', 'originales'] as const).map((k) => ({ k, p: getProduct(seriesPick[k]) ?? getByLine(k)[0] }));
  // Starting price per series: the lowest price of anything in stock in it
  const lowest = (ps: { price: number; inStock: boolean }[]) => { const v = ps.filter((p) => p.inStock).map((p) => p.price); return v.length ? Math.min(...v) : null; };
  // Styled series photos, when the house has one, win over the product packshot.
  const SERIES_PHOTO: Record<string, string> = { gazaal: '/series/gazaal.webp', noorjes: '/series/noorjes.webp', 'misk-al-gazaal': '/series/misk-al-gazaal.webp', bakhoor: '/series/bakhoor-v2.webp', originales: '/series/originales-v2.webp' };
  const seriesImage = (k: string) => SERIES_PHOTO[k] ?? (getProduct(seriesPick[k]) ?? getByLine(k)[0])?.images[0];
  const series = [
    ...(['gazaal', 'noorjes', 'misk-al-gazaal', 'originales'] as const).map((k) => ({
      key: k, name: t.lines[k], href: `/collections/${k}`, image: seriesImage(k), from: lowest(getByLine(k)),
    })),
    { key: 'bakhoor', name: t.categories.bakhoor.title, href: '/shop/bakhoor', image: SERIES_PHOTO.bakhoor ?? catImage('bakhoor'), from: lowest(getByCategory('bakhoor')) },
  ];
  // Shop by wearer: one hero bottle per group (best seller with a photo, perfumes only) and its starting price
  const perfumes = getProducts().filter((p) => p.category !== 'bakhoor' && p.inStock);
  const wearerPick: Record<string, string> = { unisex: 'the-legend-eau-de-parfum-100ml-unisex' };
  const wearers = (['men', 'women', 'unisex'] as const).map((key) => {
    const group = perfumes.filter((p) => p.gender === key);
    const hero = getProduct(wearerPick[key] ?? '') ?? [...group].sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99)).find((p) => p.images[0]);
    return { key, image: hero?.images[0], from: lowest(group) };
  });
  const gifts = getProducts().filter((p) => p.line === 'originales').slice(0, 4); // the most giftable, most luxurious line

  return (
    <>
      <HeroSlides slides={campaignSlides()} />

      {/* Shop by category */}
      <section className="section-sm" data-theme="light">
        <div className="container">
          <div className="section-head">
            <SplitHeading className="h2">{t.home.categoriesTitle}</SplitHeading>
          </div>
          <Reveal className="cat-tiles series">
            {series.map((s) => (
              <Link key={s.key} href={href(s.href)} className={`cat-tile${s.key === 'originales' || s.key in SERIES_PHOTO ? ' is-photo' : ''}`} data-k={s.key} data-reveal>
                <span className="cat-tile-media">
                  {s.image && <Image src={s.image} alt="" fill sizes="(min-width:900px) 20vw, 50vw" />}
                </span>
                <span className="cat-tile-label">
                  <span className="cat-tile-text">
                    <span className="cat-tile-name">{s.name}</span>
                    {s.from !== null && <span className="cat-tile-from">{fmt(t.home.fromPrice, { amount: money(s.from, locale) })}</span>}
                  </span>
                  <span className="cat-tile-arrow" aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Best sellers */}
      <section className="section-sm" data-theme="light">
        <Carousel
          label={t.home.bestTitle}
          head={
            <>
              <SplitHeading className="h2">{t.home.bestTitle}</SplitHeading>
              <p className="lead muted" style={{ marginTop: 12 }}>{t.home.bestLine}</p>
              <Link href={href('/shop?sort=best-selling')} className="btn btn-champagne" style={{ marginTop: 24 }}>{t.nav.shopAll} <span className="dir-arrow" aria-hidden="true">→</span></Link>
            </>
          }
        >
          {best.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 2} />
          ))}
        </Carousel>
      </section>

      {/* Shop by wearer: for him, for her, unisex (replaces the Signature feature, owner 27 Nov) */}
      <section className="section-sm" data-theme="light">
        <div className="container">
          <div className="section-head">
            <SplitHeading className="h2">{t.home.wearerTitle}</SplitHeading>
          </div>
          {/* Expanding panels: the panel in focus widens and its bottle comes forward */}
          <Reveal className="wearer-panels">
            {wearers.map((w) => (
              <Link key={w.key} href={href(`/shop?gender=${w.key}`)} className="wearer-panel" data-reveal>
                <span className="wearer-media">
                  {w.image && <Image src={w.image} alt="" fill sizes="(min-width:900px) 45vw, 90vw" />}
                </span>
                <span className="wearer-copy">
                  <span className="wearer-name">{t.gender[w.key]}</span>
                  <span className="wearer-cta link">{t.nav.shop} <span className="dir-arrow" aria-hidden="true">→</span></span>
                </span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Brand story on Ivory: words go Muted Teal to Deep Teal as you read (the Ivory twin of Our House's Teal to Champagne) */}
      <section className="section home-story" data-theme="light">
        <div className="container-text">
          <p className="eyebrow">{t.brand}</p>
          <HighlightText text={t.home.muskStory} className="musk-story" />
          <Link href={href('/our-house')} className="btn btn-secondary" style={{ marginTop: 40 }}>{t.home.readStory}</Link>
        </div>
      </section>

      {ritual.length > 0 && <Ritual products={ritual} />}

      {/* Our lines (7hink: stacking-cards-parallax, CSS sticky) */}
      <section className="section" data-theme="light">
        <div className="container">
          <div className="section-head">
            <SplitHeading className="h2">{t.home.linesTitle}</SplitHeading>
          </div>
          <LinesStack items={lines.map(({ k, p }) => ({ k, title: t.lines[k], copy: t.home.linesCopy[k], explore: t.home.explore, href: href(`/collections/${k}`), img: p?.images[0], alt: p?.name ?? t.lines[k] }))} />
        </div>
      </section>

      {/* Shop by price */}
      <section className="section-sm center" data-theme="light">
        <div className="container">
          <h2 className="h2" style={{ marginBottom: 32 }}>{t.home.priceTitle}</h2>
          <div className="price-pills">
            {(['under-100', '100-150', 'over-150'] as const).map((k) => (
              <Link key={k} href={href(`/shop?price=${k}`)} className="chip price-chip">{t.shop.prices[k]}</Link>
            ))}
          </div>
        </div>
      </section>

      {/* Gifts */}
      <section className="section dark gifts-band" data-theme="dark">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{t.home.giftsEyebrow}</p>
              <SplitHeading className="h2">{t.home.giftsTitle}</SplitHeading>
              <p className="lead" style={{ marginTop: 12 }}>{t.home.giftsLine}</p>
            </div>
            <Link href={href('/gifts')} className="btn btn-primary">{t.home.shopGifts}</Link>
          </div>
          <Reveal className="grid-products">
            {gifts.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </Reveal>
        </div>
      </section>

      {/* Trust marquee (7hink: marquee-with-scroll-direction, CSS) */}
      <div className="marquee" aria-label="Why shop with us">
        <div className="marquee-track">
          {[...t.home.trust, ...t.home.trust].map((x, i) => (
            <span key={i} aria-hidden={i >= t.home.trust.length}>{x}</span>
          ))}
        </div>
      </div>
    </>
  );
}
