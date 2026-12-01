"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { FAMILIES, familiesOf } from "@/features/design/lib/scent";
import type { Product } from "@/features/design/lib/commerce/types";
import {
  gsap,
  Flip,
  ScrollTrigger,
  useGSAP,
  MOTION,
} from "@/features/design/lib/gsap";
import { useLocale, fmt } from "./providers";
import { ProductCard } from "./product-card";
import { IconClose, IconSearch } from "./ui/icons";
import { EmptyState } from "./ui/empty-state";
import { Link } from "@/i18n/navigation";
import { useCatalog } from "@/features/design/components/runtime";
import { useDialog } from "@/features/design/lib/use-dialog";

type Sort = "best-selling" | "newest" | "price-asc" | "price-desc";
const SERIES = ["gazaal", "noorjes", "misk-al-gazaal", "originales"] as const;
const seriesOf = (p: Product) => p.source.lineupSlug ?? "misk-al-gazaal";
type PriceBand = "under-100" | "100-150" | "over-150";
export interface ListingInit {
  sort?: string;
  family?: string;
  q?: string;
  gender?: string;
  price?: string;
  category?: string;
  line?: string;
}

const PAGE = 24;
const inBand = (p: number, b: PriceBand) =>
  b === "under-100"
    ? p < 100
    : b === "100-150"
      ? p >= 100 && p <= 150
      : p > 150;

/** 7hink: multi-filter-setup-multi-match (logic) + list-grid-toggle-flip. */
export function Listing({
  products,
  init,
  lockCategory,
}: {
  products: Product[];
  init: ListingInit;
  lockCategory?: boolean;
}) {
  const { searchProducts, lineups } = useCatalog();
  const { t, href, locale } = useLocale();
  const SERIES = [...lineups.map((l) => l.slug), "misk-al-gazaal"];
  const lineLabel = (key: string) => {
    const line = lineups.find((l) => l.slug === key);
    return line
      ? locale === "ar"
        ? line.titleAr || line.title
        : line.title
      : "Misk Al Gazaal";
  };
  const grid = useRef<HTMLDivElement>(null);
  const [sort, setSort] = useState<Sort>((init.sort as Sort) || "best-selling");
  const [cats, setCats] = useState<string[]>(
    init.category && !lockCategory ? [init.category] : [],
  );
  const [genders, setGenders] = useState<string[]>(
    init.gender ? [init.gender] : [],
  );
  const [prices, setPrices] = useState<PriceBand[]>(
    init.price ? [init.price as PriceBand] : [],
  );
  const [series, setSeries] = useState<string[]>(init.line ? [init.line] : []);
  const [fams, setFams] = useState<string[]>(
    init.family ? init.family.split(",") : [],
  );
  const [view, setView] = useState<"grid" | "list">("grid");
  const [shown, setShown] = useState(PAGE);
  const [sheet, setSheet] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef, sheet, () => setSheet(false));
  const [query, setQuery] = useState(init.q ?? "");
  const [openMenu, setOpenMenu] = useState<
    null | "category" | "series" | "family" | "gender" | "price"
  >(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !(e.target as HTMLElement).closest?.(".fdrop")
      )
        setOpenMenu(null);
    };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!sheet) return;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [sheet]);

  const prevHeight = useRef(0);
  const capture = () => {
    if (!grid.current) return;
    prevHeight.current = grid.current.offsetHeight;
    flipState.current = Flip.getState(grid.current.querySelectorAll(".card"));
  };
  const toggle = <T extends string>(list: T[], v: T, set: (x: T[]) => void) => {
    capture();
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  };

  const result = useMemo(() => {
    const matches = query.trim()
      ? new Set(searchProducts(query).map((p) => p.slug))
      : null;
    let r = products.filter(
      (p) =>
        (!matches || matches.has(p.slug)) &&
        (!cats.length || cats.includes(p.category)) &&
        (!series.length || series.includes(seriesOf(p))) &&
        (!genders.length ||
          genders.includes(p.gender) ||
          (p.gender === "unisex" && genders.length > 0)) &&
        (!prices.length || prices.some((b) => inBand(p.price, b))) &&
        (!fams.length || familiesOf(p).some((f) => fams.includes(f))),
    );
    r = [...r];
    if (sort === "price-asc") r.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") r.sort((a, b) => b.price - a.price);
    else if (sort === "best-selling")
      r.sort((a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99));
    else
      r.sort((a, b) =>
        (b.source.createdAt ?? "").localeCompare(a.source.createdAt ?? ""),
      );
    return r;
  }, [products, cats, series, genders, prices, fams, sort, query]);

  useGSAP(
    () => {
      if (
        !flipState.current ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        flipState.current = null;
        return;
      }
      // Cards are positioned absolutely while they animate, which would collapse the grid and pull the
      // footer up over them. Hold the grid at the taller of its old/new height until the animation ends.
      const el = grid.current!;
      gsap.killTweensOf(el);
      el.style.minHeight = "";
      const newHeight = el.offsetHeight;
      // Hold the taller height while cards move, then ease the grid (and the footer) to its new size.
      gsap.set(el, { minHeight: Math.max(prevHeight.current, newHeight) });
      Flip.from(flipState.current, {
        onComplete: () => {
          gsap.to(el, {
            minHeight: newHeight,
            duration: MOTION.fast,
            ease: "brand",
            clearProps: "minHeight",
            onComplete: () => ScrollTrigger.refresh(),
          });
        },
        duration: MOTION.base,
        ease: "brand",
        absolute: true,
        nested: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { autoAlpha: 0, scale: 0.96 },
            { autoAlpha: 1, scale: 1, duration: MOTION.base },
          ),
        onLeave: (els) =>
          gsap.to(els, { autoAlpha: 0, scale: 0.96, duration: MOTION.fast }),
      });
      flipState.current = null;
    },
    { dependencies: [result, view], scope: grid },
  );

  const active =
    cats.length +
    series.length +
    fams.length +
    genders.length +
    prices.length +
    (query.trim() ? 1 : 0);
  const clearAll = () => {
    capture();
    setCats([]);
    setSeries([]);
    setGenders([]);
    setPrices([]);
    setFams([]);
    setQuery("");
  };

  const filters = (
    <div className="filters">
      {!lockCategory && (
        <fieldset>
          <legend>{t.shop.category}</legend>
          <div className="chips">
            {(["perfumes", "oud", "bakhoor", "body-spray"] as const).map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  className="chip"
                  aria-pressed={cats.includes(c)}
                  onClick={() => toggle(cats, c, setCats)}
                >
                  {t.categories[c].title}
                </button>
              ),
            )}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend>{t.shop.series}</legend>
        <div className="chips">
          {SERIES.map((k) => (
            <button
              key={k}
              type="button"
              className="chip"
              aria-pressed={series.includes(k)}
              onClick={() => toggle(series, k, setSeries)}
            >
              {lineLabel(k)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.shop.family}</legend>
        <div className="chips">
          {FAMILIES.map((f) => (
            <button
              key={f}
              type="button"
              className="chip"
              aria-pressed={fams.includes(f)}
              onClick={() => toggle(fams, f, setFams)}
            >
              {t.shop.families[f]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.shop.gender}</legend>
        <div className="chips">
          {(["women", "men", "unisex"] as const).map((g) => (
            <button
              key={g}
              type="button"
              className="chip"
              aria-pressed={genders.includes(g)}
              onClick={() => toggle(genders, g, setGenders)}
            >
              {t.gender[g]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.shop.price}</legend>
        <div className="chips">
          {(["under-100", "100-150", "over-150"] as const).map((b) => (
            <button
              key={b}
              type="button"
              className="chip"
              aria-pressed={prices.includes(b)}
              onClick={() => toggle(prices, b, setPrices)}
            >
              {t.shop.prices[b]}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );

  return (
    <>
      <div className="toolbar">
        <div className="container shop-bar">
          {/* Search */}
          <label className="shop-search">
            <IconSearch />
            <span className="sr-only">{t.nav.search}</span>
            <input
              type="search"
              value={query}
              placeholder={t.shop.searchPlaceholder}
              onChange={(e) => {
                capture();
                setQuery(e.target.value);
                setShown(PAGE);
              }}
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="shop-search-clear"
                aria-label={t.shop.clear}
                onClick={() => {
                  capture();
                  setQuery("");
                }}
              >
                <IconClose />
              </button>
            )}
          </label>

          {/* Filter dropdowns (desktop) */}
          <div className="shop-filters only-desktop">
            {(
              [
                ...(!lockCategory
                  ? [
                      [
                        "category",
                        t.shop.category,
                        (
                          ["perfumes", "oud", "bakhoor", "body-spray"] as const
                        ).map((c) => [c, t.categories[c].title] as const),
                        cats,
                        setCats,
                      ] as const,
                    ]
                  : []),
                [
                  "series",
                  t.shop.series,
                  SERIES.map((k) => [k, lineLabel(k)] as const),
                  series,
                  setSeries,
                ] as const,
                [
                  "family",
                  t.shop.family,
                  FAMILIES.map((f) => [f, t.shop.families[f]] as const),
                  fams,
                  setFams,
                ] as const,
                [
                  "gender",
                  t.shop.gender,
                  (["women", "men", "unisex"] as const).map(
                    (g) => [g, t.gender[g]] as const,
                  ),
                  genders,
                  setGenders,
                ] as const,
                [
                  "price",
                  t.shop.price,
                  (["under-100", "100-150", "over-150"] as const).map(
                    (b) => [b, t.shop.prices[b]] as const,
                  ),
                  prices,
                  setPrices,
                ] as const,
              ] as const
            ).map(([key, label, options, selected, set]) => (
              <div key={key} className="fdrop">
                <button
                  type="button"
                  className="chip fdrop-btn"
                  aria-expanded={openMenu === key}
                  aria-pressed={(selected as readonly string[]).length > 0}
                  onClick={() =>
                    setOpenMenu(
                      openMenu === key
                        ? null
                        : (key as
                            | "category"
                            | "series"
                            | "family"
                            | "gender"
                            | "price"),
                    )
                  }
                >
                  {label}
                  {(selected as readonly string[]).length > 0 && (
                    <span className="fdrop-count">
                      {(selected as readonly string[]).length}
                    </span>
                  )}
                  <span className="fdrop-caret" aria-hidden="true">
                    ▾
                  </span>
                </button>
                {openMenu === key && (
                  <div className="fdrop-menu" role="menu">
                    {options.map(([value, text]) => {
                      const on = (selected as readonly string[]).includes(
                        value,
                      );
                      return (
                        <label key={value} className="fdrop-option">
                          <input
                            type="checkbox"
                            className="check"
                            checked={on}
                            onChange={() =>
                              toggle(
                                selected as string[],
                                value as string,
                                set as (x: string[]) => void,
                              )
                            }
                          />
                          {text}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {active > 0 && (
              <button type="button" className="link small" onClick={clearAll}>
                {t.shop.clear}
              </button>
            )}
          </div>

          {/* Mobile: one Filter button opens the sheet */}
          <button
            type="button"
            className="chip only-mobile"
            onClick={() => setSheet(true)}
          >
            {t.shop.filter}
            {active ? ` (${active})` : ""}
          </button>

          <div className="shop-bar-end">
            <span className="small muted" aria-live="polite">
              {fmt(t.shop.results, { n: result.length })}
            </span>
            <label htmlFor="sort" className="sr-only">
              {t.shop.sort}
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) => {
                capture();
                setSort(e.target.value as Sort);
              }}
            >
              {(Object.keys(t.shop.sorts) as Sort[]).map((k) => (
                <option key={k} value={k}>
                  {t.shop.sorts[k]}
                </option>
              ))}
            </select>
            <div
              className="view-toggle only-desktop"
              role="group"
              aria-label={`${t.shop.grid} / ${t.shop.list}`}
            >
              {(["grid", "list"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  aria-label={v === "grid" ? t.shop.grid : t.shop.list}
                  title={v === "grid" ? t.shop.grid : t.shop.list}
                  onClick={() => {
                    if (view !== v) {
                      capture();
                      setView(v);
                    }
                  }}
                >
                  {v === "grid" ? (
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      aria-hidden="true"
                    >
                      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
                      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
                      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
                      <rect
                        x="13.5"
                        y="13.5"
                        width="6.5"
                        height="6.5"
                        rx="1.5"
                      />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      width="20"
                      height="20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <rect x="4" y="5" width="4" height="4" rx="1" />
                      <rect x="4" y="15" width="4" height="4" rx="1" />
                      <path d="M11 7h9M11 17h9" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container section-sm" style={{ paddingTop: 32 }}>
        <h2 className="sr-only">
          {t.shop.results.replace(/\{n\}/, String(result.length))}
        </h2>
        <div
          ref={grid}
          className={`grid-products${view === "list" ? " is-list" : ""}`}
        >
          {result.slice(0, shown).map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 4} />
          ))}
        </div>
        {result.length === 0 && (
          <EmptyState title={t.ux.emptyShopTitle} line={t.ux.emptyShopLine}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={clearAll}
            >
              {t.shop.clear}
            </button>
            <Link href={href("/scent-finder")} className="btn btn-secondary">
              {t.finder.nav}
            </Link>
          </EmptyState>
        )}
        {shown < result.length && (
          <div className="center" style={{ marginTop: 48 }}>
            <p className="small muted">
              {fmt(t.shop.showing, {
                a: Math.min(shown, result.length),
                b: result.length,
              })}
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShown(shown + PAGE)}
            >
              {t.shop.loadMore}
            </button>
          </div>
        )}
      </div>

      {sheet && (
        <>
          <div className="overlay" onClick={() => setSheet(false)} />
          <div
            ref={sheetRef}
            className="drawer start"
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={t.shop.filter}
          >
            <div className="drawer-head">
              <strong
                style={{
                  fontWeight: 500,
                  fontSize: "max(18px, var(--fs-min-desktop, 0px))",
                }}
              >
                {t.shop.filter}
              </strong>
              <button
                type="button"
                className="icon-btn"
                aria-label={t.nav.close}
                onClick={() => setSheet(false)}
              >
                <IconClose />
              </button>
            </div>
            <div className="drawer-body">{filters}</div>
            <div className="drawer-foot" style={{ display: "grid", gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => setSheet(false)}
              >
                {fmt(t.shop.apply, { n: result.length })}
              </button>
              {active > 0 && (
                <button
                  type="button"
                  className="link small"
                  onClick={clearAll}
                  style={{ justifySelf: "center" }}
                >
                  {t.shop.clear}
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
