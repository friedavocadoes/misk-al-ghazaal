"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  gsap,
  SplitText,
  ScrollTrigger,
  MOTION,
  inView,
  afterIntro,
} from "@/features/design/lib/gsap";

/**
 * Title cascade for the whole site (one implementation, so every page behaves the same):
 *   eyebrow above the title fades up → title words rise from a mask → subtitle lines fade up.
 * Runs on every page for main-content h1/h2 (and h3 styled as .h1/.h2). Uses the 'reveal' ease.
 * Skipped: the hero slider (its own choreography), dialogs, visually hidden headings, anything
 * inside a [data-reveal] item (those already rise with their card), and reduced-motion visitors.
 * Splits by words only, so Arabic letters stay joined.
 */
const TITLES = "main h1, main h2, main h3.h1, main h3.h2";
const SKIP =
  '.hs, [role="dialog"], [data-reveal], [data-reveal-root="self"], .sr-only, .finder, .cascade-skip';

function subtitlesOf(h: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  let n = h.nextElementSibling as HTMLElement | null;
  while (n && out.length < 2 && n.tagName === "P") {
    out.push(n);
    n = n.nextElementSibling as HTMLElement | null;
  }
  return out;
}

/** True once React has hydrated (or rendered) this node. Splitting before that breaks hydration. */
function isHydrated(el: Element) {
  return Object.keys(el).some((k) => k.startsWith("__reactFiber"));
}

export function Cascade() {
  const pathname = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const splits: { split: SplitText; el: HTMLElement }[] = [];
    const triggers: ScrollTrigger[] = [];
    const tweens: gsap.core.Timeline[] = [];
    let raf = 0;
    let idle = 0;
    let tries = 0;
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const animate = (h: HTMLElement) => {
      h.dataset.cascaded = "1";
      const eyebrow = h.previousElementSibling?.classList.contains("eyebrow")
        ? (h.previousElementSibling as HTMLElement)
        : null;
      const subs = subtitlesOf(h);
      const split = SplitText.create(h, {
        type: "words",
        mask: "words",
        wordsClass: "split-word",
      });
      splits.push({ split, el: h });
      gsap.set(split.masks, {
        padding: "0 0.06em 0.14em",
        margin: "0 -0.06em -0.14em",
      });
      const extras = [eyebrow, ...subs].filter(Boolean) as HTMLElement[];
      gsap.set(split.words, { yPercent: 110 });
      if (extras.length) gsap.set(extras, { autoAlpha: 0, y: 16 });
      const delay = Number(h.dataset.cascadeDelay || 0);
      const tl = gsap.timeline({
        paused: true,
        delay,
        defaults: { ease: "reveal" },
      });
      if (eyebrow)
        tl.to(eyebrow, { autoAlpha: 1, y: 0, duration: MOTION.reveal }, 0);
      tl.to(
        split.words,
        { yPercent: 0, duration: MOTION.heading, stagger: MOTION.wordStagger },
        eyebrow ? 0.08 : 0,
      );
      if (subs.length)
        tl.to(
          subs,
          { autoAlpha: 1, y: 0, duration: MOTION.reveal, stagger: 0.08 },
          "-=0.6",
        );
      tweens.push(tl);
      if (inView(h)) afterIntro(() => tl.play());
      else
        triggers.push(
          ScrollTrigger.create({
            trigger: h,
            start: MOTION.start,
            once: true,
            onEnter: () => tl.play(),
          }),
        );
    };

    // Scan for titles; wait (frame by frame, up to ~3 s) for any that React hasn't hydrated yet.
    const scan = () => {
      const heads = Array.from(
        document.querySelectorAll<HTMLElement>(TITLES),
      ).filter(
        (h) => !h.closest(SKIP) && !h.dataset.cascaded && h.textContent?.trim(),
      );
      let waiting = false;
      for (const h of heads) {
        if (isHydrated(h)) animate(h);
        else waiting = true;
      }
      if (waiting && tries++ < 60) later(scan);
    };
    // Concurrent hydration can tag a node with its fiber before the whole tree is committed,
    // so scans run when the browser is idle: React's hydration tasks must have drained first.
    const later = (fn: () => void) => {
      if ("requestIdleCallback" in window)
        idle = window.requestIdleCallback(fn, { timeout: 1200 });
      else raf = setTimeout(fn, 120) as unknown as number;
    };
    later(scan);

    // Titles that appear later (recently viewed, wishlist, finder results) join the cascade too.
    const main = document.getElementById("main");
    const mo = new MutationObserver(() => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        tries = 0;
        later(scan);
      }, 120);
    });
    if (main) mo.observe(main, { childList: true, subtree: true });

    return () => {
      clearTimeout(raf);
      if (idle && "cancelIdleCallback" in window)
        window.cancelIdleCallback(idle);
      clearTimeout(debounce);
      mo.disconnect();
      triggers.forEach((t) => t.kill());
      tweens.forEach((t) => t.kill());
      splits.forEach(({ split, el }) => {
        split.revert();
        delete el.dataset.cascaded;
      });
    };
  }, [pathname]);
  return null;
}
