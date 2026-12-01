"use client";
import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale } from "./providers";
import { useCatalog } from "./runtime";
import { IconSeal, IconCheck, IconSearch } from "./ui/icons";
import { EmptyState } from "./ui/empty-state";
import { waLink } from "./whatsapp";
export function Authenticity() {
  const { t } = useLocale();
  const a = t.more.authenticity;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{a.title}</h1>
        <p className="lead muted">{a.lead}</p>
      </header>
      <div className="auth-grid">
        <section className="summary-box">
          <h2 className="h3">{a.whereTitle}</h2>
          <ul className="tick-list">
            {a.where.map((w) => (
              <li key={w}>
                <IconSeal />
                {w}
              </li>
            ))}
          </ul>
        </section>
        <section className="summary-box">
          <h2 className="h3">{a.signsTitle}</h2>
          <ul className="tick-list">
            {a.signs.map((w) => (
              <li key={w}>
                <IconCheck />
                {w}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="section-sm center">
        <h2 className="h2">{a.verifyTitle}</h2>
        <p className="lead muted">{a.verify}</p>
        <a
          href={waLink()}
          className="btn btn-primary"
          target="_blank"
          rel="noopener noreferrer"
        >
          {a.verifyCta}
        </a>
      </section>
    </div>
  );
}
export function Glossary() {
  const { t, locale } = useLocale();
  const { products } = useCatalog();
  const [q, setQ] = useState("");
  const terms = useMemo(
    () =>
      [
        ...new Map(
          products.flatMap((p) => p.source.notes).map((n) => [n.id, n]),
        ).values(),
      ]
        .filter((n) =>
          [n.name, n.nameAr, n.description, n.descriptionAr]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [products, q],
  );
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{t.more.glossary.title}</h1>
      </header>
      <div className="glossary">
        <label className="shop-search glossary-search">
          <IconSearch />
          <span className="sr-only">{t.more.glossary.filter}</span>
          <input
            type="search"
            placeholder={t.more.glossary.filter}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        {terms.length ? (
          <dl className="glossary-list">
            {terms.map((n) => (
              <div className="glossary-item" key={n.id}>
                <dt>{locale === "ar" ? n.nameAr || n.name : n.name}</dt>
                <dd>
                  {locale === "ar"
                    ? n.descriptionAr || n.description
                    : n.description}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <EmptyState title={t.ux.emptyShopTitle} />
        )}
      </div>
    </div>
  );
}
export function CorporateIntro() {
  const { t } = useLocale();
  const c = t.more.corporate;
  return (
    <>
      <section className="section-sm champagne">
        <div className="container-text center">
          <p className="eyebrow">{t.nav.gifts}</p>
          <h1 className="h1">{c.title}</h1>
          <p className="lead">{c.lead}</p>
        </div>
      </section>
      <section className="section-sm container">
        <div className="service-grid">
          {c.services.map((s) => (
            <div className="service-card" key={s.t}>
              <h2 className="h3">{s.t}</h2>
              <p className="muted">{s.d}</p>
            </div>
          ))}
        </div>
        <ol className="how-strip">
          {c.process.map((p, i) => (
            <li key={p}>
              <span className="step-num">{String(i + 1).padStart(2, "0")}</span>
              {p}
            </li>
          ))}
        </ol>
        <Link href="/pages/contact?topic=meeting" className="btn btn-primary">
          {t.nav.contact}
        </Link>
      </section>
    </>
  );
}
