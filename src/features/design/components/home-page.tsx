"use client";
import { Children, isValidElement, type ReactElement } from "react";
import { DesignImage as Image } from "./media";
import { Link } from "@/i18n/navigation";
import { useLocale } from "./providers";
import { useCatalog } from "./runtime";
import {DEFAULT_RITUAL_SLUGS} from "../lib/config";
import { money } from "../lib/format";
import type { HeroSlide } from "../data/hero";
import type { Banner } from "@/lib/types";
import type { HomepageSection } from "@/lib/store";
import { HeroSlides } from "./home/hero-slides";
import { Ritual } from "./home/ritual";
import { Carousel } from "./home/carousel";
import { ProductCard } from "./product-card";
import { Reveal } from "./motion/reveal";
import { SplitHeading } from "./motion/split-heading";
import { HighlightText } from "./motion/highlight-text";
import { LinesStack } from "./home/lines-stack";
function fmt(s: string, v: Record<string, string | number>) {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
}
export function DesignHome({
  slides,
  sections,
  brandBanners = [],
  primarySlugs,
}: {
  slides: HeroSlide[];
  sections: HomepageSection[];
  brandBanners?: Banner[];
  primarySlugs?: string[];
}) {
  const { t, href, locale } = useLocale();
  const {
    getBestSellers,
    getByCategory,
    getByLine,
    getProduct,
    getProducts,
    settings,
    lineups,
    paymentMethods,
  } = useCatalog();
  const carousel = sections.find((s) => s.kind === "products_carousel");
  const best = primarySlugs
    ? primarySlugs.flatMap((slug) => getProduct(slug) ?? [])
    : carousel?.config?.mode === "manual"
      ? (carousel.config.slugs ?? [])
          .flatMap((slug) => getProduct(slug) ?? [])
          .slice(0, carousel.config.limit ?? 8)
      : getBestSellers(carousel?.config.limit ?? 8);
  const configuredRitual = settings.content["home.ritualSlugs"]?.split(",").map(s=>s.trim()).filter(Boolean) ?? [];
  const ritual = Array.from(new Set(configuredRitual.length ? configuredRitual : DEFAULT_RITUAL_SLUGS))
    .slice(0,3).map(slug=>getProduct(slug))
    .filter((p):p is NonNullable<typeof p>=>!!p);
  const catPick: Record<string, string> = {
    perfumes: "the-legend-eau-de-parfum-100ml-unisex",
    musk: "golden-musk-100ml-unisex",
    oud: "amber-oud-100ml-unisex",
    bakhoor: "al-aqeedha-from-misk-al-ghazal-best-bakhoor",
  };
  const catImage = (c: string) =>
    (getProduct(catPick[c]) ?? getByCategory(c)[0])?.images[0];
  // Shop by series: the four perfume lines, then bakhoor
  const seriesPick: Record<string, string> = {
    gazaal: "gazaal-chancellor-edp-100ml",
    noorjes: "noorjes-luxury-star-times-edp-100ml",
    "misk-al-gazaal": "the-legend-eau-de-parfum-100ml-unisex",
    originales: "originales-sultanic",
  };
  // Note: Originales has no packshot on white yet, so its tile uses the styled photo (a reshoot is on the photography list).
  // Our lines use the same hero bottle as their series tile (not simply the first product, which may be a cropped box shot)
  const lines = lineups.map((line) => ({
    k: line.slug,
    title: locale === "ar" ? line.titleAr || line.title : line.title,
    p:
      getProduct(
        settings.content[`series.${line.slug}.product`] ??
          seriesPick[line.slug],
      ) ?? getByLine(line.slug)[0],
  }));
  // Starting price per series: the lowest price of anything in stock in it
  const lowest = (ps: { price: number; inStock: boolean }[]) => {
    const v = ps.filter((p) => p.inStock).map((p) => p.price);
    return v.length ? Math.min(...v) : null;
  };
  // Styled series photos, when the house has one, win over the product packshot.
  const SERIES_PHOTO: Record<string, string> = {
    gazaal: "/series/gazaal.webp",
    noorjes: "/series/noorjes.webp",
    "misk-al-gazaal": "/series/misk-al-gazaal.webp",
    bakhoor: "/series/bakhoor-v2.webp",
    originales: "/series/originales-v2.webp",
  };
  const seriesImage = (k: string) =>
    settings.content[`series.${k}.image`] ||
    SERIES_PHOTO[k] ||
    (getProduct(seriesPick[k]) ?? getByLine(k)[0])?.images[0];
  const series = [
    ...lineups.map((line) => ({
      key: line.slug,
      name: locale === "ar" ? line.titleAr || line.title : line.title,
      href: line.slug === "originales" ? "/originales" : `/collections/${line.slug}`,
      image: seriesImage(line.slug),
      from: lowest(getByLine(line.slug)),
    })),
    {
      key: "bakhoor",
      name: t.categories.bakhoor.title,
      href: "/shop/bakhoor",
      image: SERIES_PHOTO.bakhoor ?? catImage("bakhoor"),
      from: lowest(getByCategory("bakhoor")),
    },
  ];
  // Shop by wearer: one hero bottle per group (best seller with a photo, perfumes only) and its starting price
  const perfumes = getProducts().filter(
    (p) => p.category !== "bakhoor" && p.inStock,
  );
  const wearerPick: Record<string, string> = {
    unisex: "the-legend-eau-de-parfum-100ml-unisex",
  };
  const wearers = (["men", "women", "unisex"] as const).map((key) => {
    const group = perfumes.filter((p) => p.gender === key);
    const hero =
      getProduct(wearerPick[key] ?? "") ??
      [...group]
        .sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99))
        .find((p) => p.images[0]);
    return { key, image: hero?.images[0], from: lowest(group) };
  });
  const gifts = getProducts()
    .filter((p) => p.line === "originales")
    .slice(0, 4); // the most giftable, most luxurious line

  const heading = (kind: string, fallback: string) => {
    const s = sections.find((s) => s.kind === kind);
    return s ? (locale === "ar" ? s.titleAr || s.title : s.title) : fallback;
  };
  const visible = (key: string) => {
    const kinds: Record<string, string> = {
      series: "collections_grid",
      best: "products_carousel",
      story: "story",
      lines: "brand_split",
    };
    return (
      settings.content[`home.${key}.enabled`] !== "false" &&
      sections.find((s) => s.kind === kinds[key])?.active !== false
    );
  };
  const trust = t.home.trust.filter(
    (text) =>
      !/tabby|tamara|تابي|تمارا/i.test(text) ||
      paymentMethods.includes("tabby") ||
      paymentMethods.includes("tamara"),
  );
  const markup = (
    <>
      {slides.length > 0 && <HeroSlides slides={slides} />}

      {/* Shop by category */}
      {visible("series") && (
        <section
          data-home-section="series"
          className="section-sm"
          data-theme="light"
        >
          <div className="container">
            <div className="section-head">
              <SplitHeading className="h2">
                {heading("collections_grid", t.home.categoriesTitle)}
              </SplitHeading>
            </div>
            <Reveal className="cat-tiles series">
              {series
                .slice(
                  0,
                  sections.find((s) => s.kind === "collections_grid")?.config
                    ?.limit ?? series.length,
                )
                .map((entry, i) => {
                  const b = brandBanners[i];
                  const s = {
                    ...entry,
                    ...(b
                      ? {
                          image: b.src,
                          name:
                            (locale === "ar"
                              ? b.titleAr || b.title
                              : b.title) || entry.name,
                          href: b.href || entry.href,
                        }
                      : {}),
                  };
                  return (
                    <Link prefetch={false}
                      key={s.key}
                      href={href(s.href)}
                      className={`cat-tile${s.key === "originales" || s.key in SERIES_PHOTO ? " is-photo" : ""}`}
                      data-k={s.key}
                      data-reveal
                    >
                      <span className="cat-tile-media">
                        {s.image && (
                          <Image
                            src={s.image}
                            mobileSrc={b?.mobileSrc}
                            mobileFallback={b?.mobileFallback}
                            fallback={b?.fallback}
                            alt={b?.alt ?? ""}
                            fill
                            sizes="(min-width:900px) 20vw, 50vw"
                            style={{
                              objectFit: b?.fit ?? "cover",
                              objectPosition: b?.focal ?? "center",
                            }}
                          />
                        )}
                      </span>
                      <span className="cat-tile-label">
                        <span className="cat-tile-text">
                          <span className="cat-tile-name">{s.name}</span>
                          {s.from !== null && (
                            <span className="cat-tile-from">
                              {fmt(t.home.fromPrice, {
                                amount: money(s.from, locale),
                              })}
                            </span>
                          )}
                        </span>
                        <span className="cat-tile-arrow" aria-hidden="true">
                          →
                        </span>
                      </span>
                    </Link>
                  );
                })}
            </Reveal>
          </div>
        </section>
      )}

      {/* Best sellers */}
      {visible("best") && (
        <section
          data-home-section="best"
          className="section-sm"
          data-theme="light"
        >
          <Carousel
            label={t.home.bestTitle}
            head={
              <>
                <SplitHeading className="h2">
                  {heading("products_carousel", t.home.bestTitle)}
                </SplitHeading>
                <p className="lead muted" style={{ marginTop: 12 }}>
                  {t.home.bestLine}
                </p>
                <Link prefetch={false}
                  href={href("/shop?sort=best-selling")}
                  className="btn btn-champagne"
                  style={{ marginTop: 24 }}
                >
                  {t.nav.shopAll}{" "}
                  <span className="dir-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </>
            }
          >
            {best.map((p, i) => (
              <ProductCard key={p.slug} product={p} priority={i < 2} />
            ))}
          </Carousel>
        </section>
      )}

      {/* Shop by wearer: for him, for her, unisex (replaces the Signature feature, owner 27 Nov) */}
      {visible("wearers") && (
        <section
          data-home-section="wearers"
          className="section-sm"
          data-theme="light"
        >
          <div className="container">
            <div className="section-head">
              <SplitHeading className="h2">{t.home.wearerTitle}</SplitHeading>
            </div>
            {/* Expanding panels: the panel in focus widens and its bottle comes forward */}
            <Reveal className="wearer-panels">
              {wearers.map((w) => (
                <Link prefetch={false}
                  key={w.key}
                  href={href(`/shop?gender=${w.key}`)}
                  className="wearer-panel"
                  data-reveal
                >
                  <span className="wearer-media">
                    {w.image && (
                      <Image
                        src={w.image}
                        alt=""
                        fill
                        sizes="(min-width:900px) 45vw, 90vw"
                      />
                    )}
                  </span>
                  <span className="wearer-copy">
                    <span className="wearer-name">{t.gender[w.key]}</span>
                    <span className="wearer-cta link">
                      {t.nav.shop}{" "}
                      <span className="dir-arrow" aria-hidden="true">
                        →
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* Brand story on Ivory: words go Muted Teal to Deep Teal as you read (the Ivory twin of Our House's Teal to Champagne) */}
      {visible("story") && (
        <section
          data-home-section="story"
          className="section home-story"
          data-theme="light"
        >
          <div className="container-text">
            <p className="eyebrow">{t.brand}</p>
            {sections.find((s) => s.kind === "story")?.title && (
              <h2 className="h2" style={{ marginBottom: 32 }}>
                {heading("story", "")}
              </h2>
            )}
            <HighlightText
              text={
                sections.find((s) => s.kind === "story")?.config?.[
                  locale === "ar" ? "descAr" : "desc"
                ] || t.home.muskStory
              }
              className="musk-story"
            />
            <Link prefetch={false}
              href={href("/our-house")}
              className="btn btn-secondary"
              style={{ marginTop: 40 }}
            >
              {t.home.readStory}
            </Link>
          </div>
        </section>
      )}

      {visible("ritual") && ritual.length === 3 && (
        <Ritual key="ritual" products={ritual} />
      )}

      {/* Our lines (7hink: stacking-cards-parallax, CSS sticky) */}
      {visible("lines") && (
        <section
          data-home-section="lines"
          className="section"
          data-theme="light"
        >
          <div className="container">
            <div className="section-head">
              <SplitHeading className="h2">
                {heading("brand_split", t.home.linesTitle)}
              </SplitHeading>
            </div>
            <LinesStack
              items={lines.map(({ k, p, title }) => ({
                k,
                title,
                copy:
                  settings.content[`series.${k}.description.${locale}`] ??
                  t.home.linesCopy[k as keyof typeof t.home.linesCopy] ??
                  "",
                explore:
                  (locale === "ar"
                    ? sections.find((s) => s.kind === "brand_split")?.config
                        ?.ctaAr
                    : undefined) ||
                  sections.find((s) => s.kind === "brand_split")?.config?.cta ||
                  t.home.explore,
                href: href(
                  k === "originales" ? "/originales" : sections.find((s) => s.kind === "brand_split")?.config
                    ?.href || `/collections/${k}`,
                ),
                img: p?.images[0],
                alt: p?.name ?? title,
              }))}
            />
          </div>
        </section>
      )}

      {/* Shop by price */}
      {visible("prices") && (
        <section
          data-home-section="prices"
          className="section-sm center"
          data-theme="light"
        >
          <div className="container">
            <h2 className="h2" style={{ marginBottom: 32 }}>
              {t.home.priceTitle}
            </h2>
            <div className="price-pills">
              {(["under-100", "100-150", "over-150"] as const).map((k) => (
                <Link prefetch={false}
                  key={k}
                  href={href(`/shop?price=${k}`)}
                  className="chip price-chip"
                >
                  {t.shop.prices[k]}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Gifts */}
      {settings.features.gifts && visible("gifts") && (
        <section
          data-home-section="gifts"
          className="section dark gifts-band"
          data-theme="dark"
        >
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">{t.home.giftsEyebrow}</p>
                <SplitHeading className="h2">{t.home.giftsTitle}</SplitHeading>
                <p className="lead" style={{ marginTop: 12 }}>
                  {settings.features.giftWrap ? t.home.giftsLine : ""}
                </p>
              </div>
              <Link prefetch={false} href={href("/gifts")} className="btn btn-primary">
                {t.home.shopGifts}
              </Link>
            </div>
            <Reveal className="grid-products">
              {gifts.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* Trust marquee (7hink: marquee-with-scroll-direction, CSS) */}
      {visible("trust") && (
        <div
          data-home-section="trust"
          className="marquee"
          aria-label="Why shop with us"
        >
          <div className="marquee-track">
            {[...trust, ...trust].map((x, i) => (
              <span key={i} aria-hidden={i >= trust.length}>
                {x}
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
  const order = (
    settings.content["home.order"] ||
    "series,best,wearers,story,ritual,lines,prices,gifts,trust"
  )
    .split(",")
    .map((s) => s.trim());
  const nodes = Children.toArray(markup.props.children);
  const position = (node: unknown) => {
    if (!isValidElement(node)) return -1;
    const e = node as ReactElement<{ "data-home-section"?: string }>;
    if (e.type === HeroSlides) return -100;
    const key =
      e.props["data-home-section"] ||
      (String(e.key).includes("ritual") ? "ritual" : "");
    const i = order.indexOf(key);
    return i < 0 ? 100 : i;
  };
  return <>{nodes.sort((a, b) => position(a) - position(b))}</>;
}
