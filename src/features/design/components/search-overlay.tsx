"use client";
import { useRouter } from "@/i18n/navigation";
import Image from "@/components/ui/storefront-image";
import { Link } from "@/i18n/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCatalog } from "@/features/design/components/runtime";
import { useLocale, fmt } from "./providers";
import { Price } from "./ui/price";
import { IconClose, IconSearch } from "./ui/icons";
import { useDialog } from "../lib/use-dialog";
import { productHref } from "@/features/design/lib/commerce/href";

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { searchProducts, getBestSellers } = useCatalog();
  const { t, href } = useLocale();
  const [q, setQ] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, true, onClose);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const results = useMemo(
    () => (q.trim() ? searchProducts(q) : getBestSellers(6)),
    [q,searchProducts,getBestSellers],
  );
  const popular = [t.nav.oud, t.nav.bakhoor, t.nav.perfumes, t.nav.gifts];

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div
        ref={panel}
        className="search-panel"
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.search}
      >
        <div className="container" style={{ padding: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <IconSearch />
            <label htmlFor="site-search" className="sr-only">
              {t.nav.search}
            </label>
            <input
              id="site-search"
              ref={input}
              className="search-input"
              placeholder={t.search.placeholder}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && q.trim()) {
                  onClose();
                  router.push(
                    href(`/search?q=${encodeURIComponent(q.trim())}`),
                  );
                }
              }}
              enterKeyHint="search"
              autoComplete="off"
            />
            <button
              type="button"
              className="icon-btn"
              aria-label={t.nav.close}
              onClick={onClose}
            >
              <IconClose />
            </button>
          </div>
          {!q && (
            <div style={{ marginTop: 20 }}>
              <p className="eyebrow">{t.search.popular}</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {popular.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className="chip"
                    onClick={() => setQ(p === t.nav.bakhoor ? "bakhoor" : p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
          {q && results.length === 0 && (
            <p className="muted" style={{ marginTop: 24 }}>
              {fmt(t.search.noResults, { q })} {t.search.tryThese}
            </p>
          )}
          <p className="eyebrow" style={{ marginTop: 28 }} aria-live="polite">
            {q ? `${t.search.results} (${results.length})` : t.home.bestTitle}
          </p>
          <div className="search-results">
            {(results.length ? results : getBestSellers(6))
              .slice(0, 12)
              .map((p) => (
                <Link
                  key={p.slug}
                  href={href(productHref(p))}
                  className="card"
                  onClick={onClose}
                >
                  <div className="card-media">
                    {p.images[0] && (
                      <Image
                        src={p.images[0]}
                        alt={p.name}
                        fill
                        sizes="200px"
                      />
                    )}
                  </div>
                  <div className="card-body">
                    <span className="card-name">{p.name}</span>
                    <Price price={p.price} original={p.originalPrice} />
                  </div>
                </Link>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
