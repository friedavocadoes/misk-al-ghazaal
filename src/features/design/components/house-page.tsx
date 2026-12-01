"use client";
import { Link } from "@/i18n/navigation";
import { useLocale } from "./providers";
import { useCatalog } from "./runtime";
import { Logo } from "./ui/logo";
import { SplitHeading } from "./motion/split-heading";
import { HighlightText } from "./motion/highlight-text";
import { LinesStack } from "./home/lines-stack";
const LINES = ["gazaal", "noorjes", "misk-al-gazaal", "originales"] as const;
const SERIES_PICK: Record<string, string> = {
  gazaal: "gazaal-chancellor-edp-100ml",
  noorjes: "noorjes-luxury-star-times-edp-100ml",
  "misk-al-gazaal": "the-legend-eau-de-parfum-100ml-unisex",
  originales: "originales-sultanic",
};

/** Our House: the full brand story (owner copy, 30 Nov). The name, the craft, the making, the promise. */
export function House() {
  const { t, href, locale } = useLocale();
  const { getByLine, getProduct, settings, lineups } = useCatalog();
  const p = t.pages;
  return (
    <>
      <section className="section center">
        <div
          className="container-text"
          style={{ display: "grid", justifyItems: "center", gap: 24 }}
        >
          <Logo variant="stacked" className="hero-logo" alt="" />
          <SplitHeading as="h1" className="h-hero" onScroll={false}>
            {p.houseTitle}
          </SplitHeading>
          <p className="lead">{p.houseLead}</p>
        </div>
      </section>

      {/* The name */}
      <section className="section dark grain" data-theme="dark">
        <div className="container-text">
          <HighlightText text={t.home.muskStory} className="musk-story" />
        </div>
      </section>

      {/* The craft, the making, the price */}
      <section className="section container house-story">
        <dl className="house-facts">
          {p.houseFacts.map((f) => (
            <div key={f.label}>
              <dt>{f.n}</dt>
              <dd>{f.label}</dd>
            </div>
          ))}
        </dl>
        {p.houseStory.map((s, i) => (
          <article key={s.title} className="house-chapter">
            <span className="house-num" aria-hidden="true">
              0{i + 1}
            </span>
            <h2 className="h2">{s.title}</h2>
            <p className="lead">{s.body}</p>
            {i === 1 && (
              <div className="house-links">
                <Link href={href("/stores")} className="btn btn-primary">
                  {p.houseVisit}
                </Link>
                <Link href={href("/contact?topic=business")} className="link">
                  {p.houseBusiness}{" "}
                  <span className="dir-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              </div>
            )}
          </article>
        ))}
        <p className="house-sign">{p.houseSign}</p>
        <div className="house-contact">
          <Link href={href("/contact")} className="btn btn-primary">
            {t.nav.contact}
          </Link>
        </div>
      </section>

      {/* The lines: the same stacking cards as the home page */}
      <section className="section" data-theme="light">
        <div className="container">
          <div className="section-head">
            <SplitHeading className="h2">{t.home.linesTitle}</SplitHeading>
          </div>
          <LinesStack
            items={LINES.map((k) => {
              const pr = getProduct(SERIES_PICK[k]) ?? getByLine(k)[0];
              return {
                k,
                title: t.lines[k],
                copy: t.home.linesCopy[k],
                explore: t.home.explore,
                href: href(`/collections/${k}`),
                img: pr?.images[0],
                alt: pr?.name ?? t.lines[k],
              };
            })}
          />
        </div>
      </section>
    </>
  );
}
