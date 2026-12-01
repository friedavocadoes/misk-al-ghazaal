"use client";
import { DesignImage as Image } from "@/features/design/components/media";
import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart, useWishlist, cartTotals } from "@/features/design/lib/cart";
import { useCatalog } from "@/features/design/components/runtime";
import { config } from "@/features/design/lib/config";
import { useLocale, fmt } from "./providers";
import { Logo, LogoCompact } from "./ui/logo";
import { LogoMorph } from "./ui/logo-morph";
import { Price } from "./ui/price";
import { useScrollLock } from "../lib/use-scroll-lock";
import { useDialog } from "@/features/design/lib/use-dialog";
import {
  IconBag,
  IconClose,
  IconHeart,
  IconMenu,
  IconSearch,
  IconArrow,
  IconUser,
} from "./ui/icons";
import { useAccount } from "@/features/design/lib/account";
import { SearchOverlay } from "./search-overlay";
import { productHref } from "@/features/design/lib/commerce/href";

const NAV = ["perfumes", "bakhoor"] as const;

/** Locale-aware Link owns the locale cookie; keep the current path/query/hash. */
function useAltLangHref() {
  const pathname = usePathname() || "/";
  const [suffix, setSuffix] = useState("");
  useEffect(() => setSuffix(window.location.search + window.location.hash), [pathname]);
  return (pathname.replace(/^\/(?:en|ar)(?=\/|$)/, "") || "/") + suffix;
}

export function Header() {
  const { getByCategory, settings, lineups, campaigns } = useCatalog();
  const { t, locale, href } = useLocale();
  const lines = useCart((s) => s.lines);
  const setOpen = useCart((s) => s.setOpen);
  const wish = useWishlist((s) => s.slugs.length);
  const [mounted, setMounted] = useState(false);
  const [menu, setMenu] = useState(false);
  const accountUser = useAccount((s) => s.user);
  const signedIn = mounted && !!accountUser;
  const menuRef = useRef<HTMLDivElement>(null);
  useDialog(menuRef, menu, () => setMenu(false));
  const [search, setSearch] = useState(false);
  const [mega, setMega] = useState<(typeof NAV)[number] | null>(null);
  const [hidden, setHidden] = useState(false);
  const [hovered, setHovered] = useState(false);
  const pathname = usePathname() ?? "/";
  // Pages that open on a dark section (the Home hero) start with the matching header, so there's no flash.
  const [returnSearch,setReturnSearch]=useState("");
  useEffect(()=>setReturnSearch(window.location.search),[pathname]);
  const loginHref=`/account/login?next=${encodeURIComponent(pathname+returnSearch)}`;
  const startsDark = /^\/(en|ar)?\/?$/.test(pathname);
  const [onDark, setOnDark] = useState(startsDark);
  const [ready, setReady] = useState(false);
  const [compact, setCompact] = useState(false);
  const [announce, setAnnounce] = useState(true);
  const headerRef = useRef<HTMLElement>(null);
  const altHref = useAltLangHref();
  const count = mounted ? cartTotals(lines, false).count : 0;
  const prevCount = useRef<number | null>(null);
  const [bagNote, setBagNote] = useState("");
  useEffect(() => {
    if (!mounted) return;
    if (prevCount.current !== null && count > prevCount.current)
      setBagNote(fmt(t.common.bagAdded, { n: count }));
    prevCount.current = count;
  }, [count, mounted, t]);

  useEffect(() => setMounted(true), []);
  // Colour transitions switch on only after the first measured state, so loading never animates.
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setReady(true)),
    );
    return () => cancelAnimationFrame(id);
  }, []);

  // 7hink: detect-scrolling-direction + check-section-theme-on-scroll + scroll-driven-header-styling
  // Only reacts to deliberate scrolls (a few px in one direction), and only updates state when it
  // actually changes, so the header never flickers between shown/hidden or between colours.
  const lockRef = useRef(false);
  lockRef.current = menu || search || !!mega;
  useEffect(() => {
    setHidden(false);
    setCompact(window.scrollY > 80);
    setOnDark(startsDark);
    let last = window.scrollY;
    let anchor = last; // scroll position where the current direction started
    let dir: 1 | -1 | 0 = 0;
    let ticking = false;
    const state = { hidden: false, compact: false, dark: startsDark };
    const THRESHOLD = 12;
    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      const d = y - last;
      last = y;
      if (d !== 0) {
        const nd = d > 0 ? 1 : -1;
        if (nd !== dir) {
          dir = nd;
          anchor = y;
        }
      }
      let hide = state.hidden;
      if (lockRef.current || y < 160) hide = false;
      else if (dir === 1 && y - anchor > THRESHOLD) hide = true;
      else if (dir === -1 && anchor - y > THRESHOLD) hide = false;
      if (hide !== state.hidden) setHidden((state.hidden = hide));

      const compactNow = y > 80;
      if (compactNow !== state.compact)
        setCompact((state.compact = compactNow));

      // Probe just below where the header sits when shown (ignores its hide animation).
      const hdr = headerRef.current;
      const ann = document.querySelector(".announce");
      const top = ann ? Math.max(ann.getBoundingClientRect().bottom, 0) : 0;
      const probeY = top + (hdr?.offsetHeight ?? 64) + 2;
      const el = document
        .elementsFromPoint(window.innerWidth / 2, probeY)
        .find(
          (n) =>
            !hdr?.contains(n) && (n as HTMLElement).closest?.("[data-theme]"),
        );
      const darkNow =
        (el as HTMLElement | undefined)
          ?.closest("[data-theme]")
          ?.getAttribute("data-theme") === "dark";
      if (darkNow !== state.dark) setOnDark((state.dark = darkNow));
    };
    const onScroll = () => {
      if (!ticking) requestAnimationFrame(update);
      ticking = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, announce]);

  // Let sticky bars below the header (e.g. the shop toolbar) follow it up when it hides.
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--header-offset",
      hidden ? "0px" : "var(--header-h)",
    );
  }, [hidden]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setMega(null);
        setSearch(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (menu || search || mega) setHidden(false);
  }, [menu, search, mega]);

  useScrollLock(menu || search);

  const headerDark = !onDark; // opposite of the section underneath
  const transparent = startsDark && !compact && !hovered && !menu && !search && !mega;
  const tone = headerDark || transparent ? "champagne" : "teal";

  return (
    <>
      {announce && (
        <div className="announce" role="region" aria-label="Announcements">
          {/* 7hink: CSS marquee. Moves right-to-left in English, left-to-right in Arabic; pauses on hover. */}
          <div className="announce-marquee">
            {[0, 1].map((copy) => (
              <ul
                key={copy}
                className="announce-track"
                aria-hidden={copy === 1}
              >
                {/* Messages repeated so the band stays full even on very wide screens */}
                {[0, 1].flatMap((r) =>
                  [
                    settings.freeShippingEnabled
                      ? fmt(t.announcement, {
                          amount: settings.freeShippingMinimum,
                        })
                      : locale === "ar"
                        ? settings.deliveryTextAr
                        : settings.deliveryText,
                  ].map((m) => (
                    <li key={`${r}-${m}`} aria-hidden={r === 1 || undefined}>
                      {m}
                    </li>
                  )),
                )}
              </ul>
            ))}
          </div>
          <button
            type="button"
            className="announce-close"
            aria-label={t.nav.close}
            onClick={() => setAnnounce(false)}
          >
            ✕
          </button>
        </div>
      )}
      <header
        ref={headerRef}
        className={`header${transparent ? " is-transparent" : ""}${hidden ? " is-hidden" : ""}${headerDark ? " on-dark" : ""}${ready ? " is-ready" : ""}`}
        onMouseEnter={() => {if(window.matchMedia("(hover: hover)").matches)setHovered(true);}}
        onMouseLeave={() => {setHovered(false);setMega(null);}}
      >
        <div className="header-bar">
          <div className="header-start">
            <button
              type="button"
              className="icon-btn only-mobile"
              aria-label={t.nav.menu}
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              <IconMenu />
            </button>
            <Link
              href={href("/")}
              className="only-desktop"
              aria-label={t.brand}
            >
              <LogoMorph compact={compact} />
            </Link>
          </div>

          <Link href={href("/")} className="only-mobile" aria-label={t.brand}>
            <LogoMorph compact />
          </Link>
          <nav className="nav-desktop" aria-label="Primary">
            <Link
              href={href("/shop")}
              className="link nav-shop"
              onMouseEnter={() => setMega(null)}
            >
              {t.nav.shop}
            </Link>
            {NAV.map((k) => (
              <Link
                key={k}
                href={href(`/shop/${k}`)}
                className="link"
                onMouseEnter={() => setMega(k)}
                onFocus={() => setMega(k)}
                aria-expanded={mega === k}
              >
                {t.nav[k]}
              </Link>
            ))}
            {settings.features.gifts && (
              <Link
                href={href("/gifts")}
                className="link"
                onMouseEnter={() => setMega(null)}
              >
                {t.nav.gifts}
              </Link>
            )}
            <Link
              href={href("/our-house")}
              className="link"
              onMouseEnter={() => setMega(null)}
            >
              {t.nav.house}
            </Link>
            <Link
              href={href("/contact")}
              className="link"
              onMouseEnter={() => setMega(null)}
            >
              {t.nav.contact}
            </Link>
          </nav>

          <div className="header-end">
            <button
              type="button"
              className="icon-btn"
              aria-label={t.nav.search}
              onClick={() => setSearch(true)}
            >
              <IconSearch />
            </button>
            <Link
              href={altHref}
              locale={locale === "ar" ? "en" : "ar"}
              className="icon-btn only-desktop lang-switch"
              lang={locale === "ar" ? "en" : "ar"}
            >
              {t.nav.language}
            </Link>
            <Link
              href={href(signedIn ? "/account" : loginHref)}
              className="icon-btn only-desktop"
              aria-label={signedIn ? t.more.acct.account : t.more.acct.signIn}
            >
              <IconUser />
            </Link>
            <Link
              href={href("/wishlist")}
              className="icon-btn only-desktop"
              aria-label={t.nav.wishlist}
            >
              <IconHeart />
              {mounted && wish > 0 && (
                <span className="badge-count">{wish}</span>
              )}
            </Link>
            <span className="sr-only" role="status" aria-live="polite">
              {bagNote}
            </span>
            <button
              type="button"
              className="icon-btn"
              aria-label={`${t.nav.bag} (${count})`}
              onClick={() => setOpen(true)}
              data-bag-target
            >
              <IconBag />
              {count > 0 && <span className="badge-count">{count}</span>}
            </button>
          </div>
        </div>

        {/* 7hink: mega-navigation-directional-hover */}
        {mega && (
          <div className="mega only-desktop" onMouseEnter={() => setMega(mega)}>
            <div className="mega-links">
              <Link href={href(`/shop/${mega}`)} onClick={() => setMega(null)}>
                {t.categories[mega].title}
              </Link>
              <p className="muted serif" style={{ margin: 0 }}>
                {t.categories[mega].line}
              </p>
              <Link
                href={href(`/shop/${mega}`)}
                className="link"
                onClick={() => setMega(null)}
              >
                {t.nav.shopAll}{" "}
                <span className="dir-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
            {/* Ways into the category: series, who it's for, and curated edits */}
            <nav className="mega-groups" aria-label={t.categories[mega].title}>
              {mega !== "bakhoor" && (
                <div className="mega-group">
                  <p className="mega-group-title">{t.nav.megaSeries}</p>
                  {lineups.map((line) => {
                    const k = line.slug;
                    return (
                      <Link
                        key={k}
                        href={href(k === "originales" ? "/originales" : `/collections/${k}`)}
                        onClick={() => setMega(null)}
                      >
                        {locale === "ar"
                          ? line.titleAr || line.title
                          : line.title}
                      </Link>
                    );
                  })}
                </div>
              )}
              {mega !== "bakhoor" && (
                <div className="mega-group">
                  <p className="mega-group-title">{t.nav.megaWearer}</p>
                  {(["men", "women", "unisex"] as const).map((g) => (
                    <Link
                      key={g}
                      href={href(`/shop/${mega}?gender=${g}`)}
                      onClick={() => setMega(null)}
                    >
                      {t.gender[g]}
                    </Link>
                  ))}
                </div>
              )}
              <div className="mega-group">
                <p className="mega-group-title">{t.nav.megaDiscover}</p>
                {mega === "perfumes" && <Link href={href("/shop/oud")} onClick={()=>setMega(null)}>{t.nav.oud}</Link>}
                <Link
                  href={href(`/shop/${mega}?sort=best-selling`)}
                  onClick={() => setMega(null)}
                >
                  {t.nav.bestSellers}
                </Link>
                <Link href={href("/new")} onClick={() => setMega(null)}>
                  {t.more.newIn.title}
                </Link>
                <Link href={href("/offers")} onClick={() => setMega(null)}>
                  {t.more.offers.title}
                </Link>
                <Link href={href("/gifts")} onClick={() => setMega(null)}>
                  {t.nav.gifts}
                </Link>
                {mega !== "bakhoor" && (
                  <Link
                    href={href("/discovery-set")}
                    onClick={() => setMega(null)}
                  >
                    {t.more.discovery.title}
                  </Link>
                )}
              </div>
            </nav>
            <div className="mega-products">
              {campaigns.map((b, i) => (
                <Link
                  key={b.id ?? i}
                  className="card"
                  href={href(b.href || "/shop")}
                  onClick={() => setMega(null)}
                >
                  <div className="card-media">
                    <Image
                      src={b.src}
                      alt={b.alt}
                      fill
                      sizes="240px"
                      style={{
                        objectFit: b.fit || "cover",
                        objectPosition: b.focal || "center",
                      }}
                    />
                  </div>
                  <div className="card-body">
                    {locale === "ar" ? b.titleAr || b.title : b.title}
                  </div>
                </Link>
              ))}
              {/* Best sellers first; musk is not a focus for the house, so it never leads the menu */}
              {[...getByCategory(mega)]
                .filter((p) => p.inStock && !/musk/i.test(p.name))
                .sort(
                  (a, b) => (a.bestSellerRank ?? 99) - (b.bestSellerRank ?? 99),
                )
                .slice(0, campaigns.length ? 1 : 3)
                .map((p) => (
                  <Link
                    key={p.slug}
                    href={href(productHref(p))}
                    onClick={() => setMega(null)}
                    className="card"
                  >
                    <div className="card-media">
                      {p.images[0] && (
                        <Image
                          src={p.images[0]}
                          alt={p.name}
                          fill
                          sizes="240px"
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
        )}
      </header>

      {/* 7hink: stacked-drawer-navigation (mobile) */}
      {menu && (
        <>
          <div className="overlay" onClick={() => setMenu(false)} />
          <div
            ref={menuRef}
            className="drawer start"
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={t.nav.menu}
          >
            <div className="drawer-head">
              <LogoMorph compact />
              <button
                type="button"
                className="icon-btn"
                aria-label={t.nav.close}
                onClick={() => setMenu(false)}
              >
                <IconClose />
              </button>
            </div>
            <div className="drawer-body mm">
              <div className="mm-cats">
                {NAV.map((k, i) => {
                  const img = getByCategory(k)[0]?.images[0];
                  return (
                    <Link
                      key={k}
                      href={href(`/shop/${k}`)}
                      className="mm-cat mm-in"
                      style={{ "--i": i } as React.CSSProperties}
                      onClick={() => setMenu(false)}
                    >
                      {img && (
                        <Image
                          src={img}
                          alt=""
                          width={120}
                          height={120}
                          sizes="64px"
                        />
                      )}
                      <span className="mm-cat-label">
                        {t.nav[k]} <IconArrow />
                      </span>
                    </Link>
                  );
                })}
              </div>
              <nav className="mm-big" aria-label={t.nav.menu}>
                {(
                  [
                    ["/shop", t.nav.shop],
                    ["/scent-finder", t.finder.nav],
                    ["/gifts", t.nav.gifts],
                  ] as const
                ).map(([p, l], i) => (
                  <Link
                    key={p}
                    href={href(p)}
                    className="mm-in"
                    style={{ "--i": i + 3 } as React.CSSProperties}
                    onClick={() => setMenu(false)}
                  >
                    <span className="mm-num" aria-hidden="true">
                      0{i + 1}
                    </span>
                    {l}
                  </Link>
                ))}
              </nav>
              <ul
                className="mm-small mm-in"
                style={{ "--i": 6 } as React.CSSProperties}
              >
                {[
                  ["/shop/oud", t.nav.oud],
                  ["/our-house", t.nav.house],
                  ["/contact", t.nav.contact],
                  ["/stores", t.nav.stores],
                  ["/journal", t.nav.journal],
                  ["/wishlist", t.nav.wishlist],
                ].map(([p, l]) => (
                  <li key={p}>
                    <Link
                      href={href(p)}
                      className="link"
                      onClick={() => setMenu(false)}
                    >
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
              {campaigns.length > 0 && (
                <div className="mm-campaigns">
                  {campaigns.map((b, i) => (
                    <Link
                      href={href(b.href || "/shop")}
                      key={b.id ?? i}
                      className="article-card"
                      onClick={() => setMenu(false)}
                    >
                      <Image
                        src={b.src}
                        mobileSrc={b.mobileSrc}
                        mobileFallback={b.mobileFallback}
                        fallback={b.fallback}
                        alt={b.alt}
                        width={400}
                        height={500}
                        sizes="40vw"
                        style={{
                          objectFit: b.fit || "cover",
                          objectPosition: b.focal || "center",
                        }}
                      />
                      <span>
                        {locale === "ar" ? b.titleAr || b.title : b.title}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="drawer-foot mm-foot">
              <Link
                href={href(signedIn ? "/account" : loginHref)}
                className="mm-acct"
                onClick={() => setMenu(false)}
              >
                <IconUser />{" "}
                {signedIn ? t.more.acct.account : t.more.acct.signIn}
              </Link>
              <Link
                href={altHref}
                locale={locale === "ar" ? "en" : "ar"}
                className="btn btn-champagne mm-lang"
                onClick={() => setMenu(false)}
                lang={locale === "ar" ? "en" : "ar"}
              >
                {t.nav.language}
              </Link>
            </div>
          </div>
        </>
      )}

      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </>
  );
}
