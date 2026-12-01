"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/features/design/lib/gsap";

/**
 * 7hink: lenis setup. Desktop pointer devices only; native scroll on touch and for reduced motion.
 * - Pauses while a drawer, menu or search is open (the page behind stays still).
 * - Scrollable overlays opt out with data-lenis-prevent so they scroll normally.
 * - Jumps to the top on page change so the new page never inherits the old scroll target.
 */
export function SmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const fine = window.matchMedia(
      "(pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches;
    if (!fine) return;
    const lenis = new Lenis({
      content: document.body,
      lerp: 0.12,
      wheelMultiplier: 0.9,
      prevent: (node) => !!node.closest?.("[data-lenis-prevent]"),
    });
    lenisRef.current = lenis;
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Stop when something locks page scroll (html overflow: hidden).
    const mo = new MutationObserver(() => {
      if (
        document.documentElement.style.overflow === "hidden" ||
        document.body.style.overflow === "hidden" ||
        document.body.hasAttribute("data-scroll-locked")
      )
        lenis.stop();
      else lenis.start();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style"],
    });
    mo.observe(document.body, {
      attributes: true,
      attributeFilter: ["style", "data-scroll-locked"],
    });
    return () => {
      mo.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);

  useEffect(() => {
    lenisRef.current?.resize();
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [pathname]);

  return null;
}
