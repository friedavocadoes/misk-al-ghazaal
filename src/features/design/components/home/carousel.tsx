"use client";
import { Children, useEffect, useRef, type ReactNode } from "react";
import { IconArrow, IconArrowBack } from "../ui/icons";
import { useLocale } from "../providers";

/**
 * Product carousel that loops without end: native scroll-snap (touch, trackpad, wheel, RTL and keyboard all work),
 * plus round previous / next buttons. The cards are rendered three times; the visitor always sits in the middle set,
 * and when a scroll settles in a copy the position jumps by one set width, invisibly, so there is never an end.
 * Copies are hidden from screen readers and can't be tabbed into. In Arabic the direction flips with the page.
 */
export function Carousel({
  children,
  label,
  head,
}: {
  children: ReactNode;
  label: string;
  head?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const n = items.length;
  const { t } = useLocale();

  // Width of one full set of cards (distance from card 0 to card n).
  const setWidth = () => {
    const c = ref.current;
    if (!c || n === 0) return 0;
    const a = c.children[0] as HTMLElement,
      b = c.children[n] as HTMLElement | undefined;
    return b ? Math.abs(b.offsetLeft - a.offsetLeft) : 0;
  };
  const sign = () => (document.documentElement.dir === "rtl" ? -1 : 1);

  // Start in the middle set, and re-centre after every scroll that ends in a copy.
  useEffect(() => {
    const c = ref.current;
    if (!c || n < 2) return;
    const centre = () => {
      const w = setWidth();
      if (!w) return;
      const pos = Math.abs(c.scrollLeft);
      let next = pos;
      if (pos < w * 0.5) next = pos + w;
      else if (pos >= w * 1.5) next = pos - w;
      if (next !== pos) {
        const snap = c.style.scrollSnapType;
        c.style.scrollSnapType = "none";
        c.scrollLeft = sign() * next;
        requestAnimationFrame(() => {
          c.style.scrollSnapType = snap;
        });
      }
    };
    c.scrollLeft = sign() * setWidth();
    let timer = 0;
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(centre, 140);
    };
    c.addEventListener("scroll", onScroll, { passive: true });
    c.addEventListener("scrollend", centre);
    const onResize = () => {
      c.scrollLeft = sign() * setWidth();
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      c.removeEventListener("scroll", onScroll);
      c.removeEventListener("scrollend", centre);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const go = (next: boolean) => {
    const c = ref.current;
    if (!c) return;
    const card = c.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(c).columnGap) || 0;
    const step = card
      ? card.getBoundingClientRect().width + gap
      : c.clientWidth * 0.8;
    c.scrollBy({ left: (next ? 1 : -1) * sign() * step, behavior: "smooth" });
  };

  const copy = (key: string) =>
    items.map((child, i) => (
      <div
        key={`${key}-${i}`}
        className="carousel-clone"
        aria-hidden="true"
        inert
      >
        {child}
      </div>
    ));

  return (
    <div>
      <div className="container section-head">
        {head && <div>{head}</div>}
        <nav className="carousel-nav" aria-label={label}>
          <button
            type="button"
            onClick={() => go(false)}
            aria-label={t.common.prev}
          >
            <IconArrowBack />
          </button>
          <button
            type="button"
            onClick={() => go(true)}
            aria-label={t.common.next}
          >
            <IconArrow />
          </button>
        </nav>
      </div>
      <div
        ref={ref}
        className="carousel"
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {n > 1 && copy("a")}
        {children}
        {n > 1 && copy("b")}
      </div>
    </div>
  );
}
