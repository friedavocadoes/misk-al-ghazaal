"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/features/design/lib/gsap";

/** Reference wheel easing, driven by the same clock as the visual animations.
 * Touch/reduced motion stay native. Observe the growing body, not a viewport-sized
 * root, so streamed content never leaves the footer outside Lenis' scroll range. */
export function SmoothScroll() {
  const pathname = usePathname();
  const current = useRef<Lenis | null>(null);
  useEffect(() => {
    const query = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const exposed = window as unknown as { __lenis?: Lenis };
    let release: (() => void) | undefined;
    const configure = () => {
      release?.(); release = undefined;
      if (!query.matches) return;
      const lenis = new Lenis({
        content: document.body,
        lerp: 0.12,
        wheelMultiplier: 0.9,
        autoRaf: false,
        prevent: node => !!node.closest?.('[data-lenis-prevent], [role="dialog"], [role="listbox"]'),
      });
      current.current = lenis; exposed.__lenis = lenis;
      const sync = () => {
        const locked = document.documentElement.style.overflow === "hidden" ||
          document.body.style.overflow === "hidden" || document.body.hasAttribute("data-scroll-locked");
        if (locked) lenis.stop(); else lenis.start();
      };
      const observer = new MutationObserver(sync);
      observer.observe(document.documentElement, {attributes:true,attributeFilter:["style"]});
      observer.observe(document.body, {attributes:true,attributeFilter:["style","data-scroll-locked"]});
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (seconds: number) => lenis.raf(seconds * 1000);
      // Advance scroll before GSAP paints its scroll-linked animations, on one clock.
      gsap.ticker.add(tick, false, true);
      gsap.ticker.lagSmoothing(0);
      sync();
      release = () => {
        observer.disconnect(); gsap.ticker.remove(tick);
        lenis.off("scroll", ScrollTrigger.update); lenis.destroy();
        if (current.current === lenis) current.current = null;
        if (exposed.__lenis === lenis) delete exposed.__lenis;
      };
    };
    configure(); query.addEventListener("change", configure);
    return () => { query.removeEventListener("change", configure); release?.(); };
  }, []);
  useEffect(() => {
    // Cancel the departing page's inertia while preserving Next's back/hash restoration.
    current.current?.resize();
    current.current?.scrollTo(window.scrollY, {immediate:true,force:true});
    const frame = requestAnimationFrame(() => { current.current?.resize(); ScrollTrigger.refresh(true); });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
