"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";

let registered = false;
if (typeof window !== "undefined" && !registered) {
  gsap.registerPlugin(
    ScrollTrigger,
    SplitText,
    Flip,
    CustomEase,
    DrawSVGPlugin,
    useGSAP,
  );
  /** One motion language for the whole site (tuned in the 7hink Easings tool). */
  CustomEase.create("brand", "0.25, 0.1, 0.25, 1"); // UI transitions (matches CSS --ease)
  CustomEase.create("brandOut", "0.16, 1, 0.3, 1"); // legacy alias, kept for safety
  // Reveal ease: the owner's linear() curve, point for point (same as CSS --ease-reveal).
  CustomEase.create(
    "reveal",
    "M0,0 L0.0333,0.079 L0.0667,0.168 L0.1,0.27 L0.1333,0.39 L0.1667,0.527 L0.2,0.656 L0.2333,0.746 L0.2667,0.806 L0.3,0.847 L0.3333,0.877 L0.3667,0.9 L0.4,0.918 L0.4333,0.933 L0.4667,0.945 L0.5,0.955 L0.5333,0.963 L0.5667,0.97 L0.6,0.976 L0.6333,0.981 L0.6667,0.985 L0.7,0.988 L0.7333,0.991 L0.7667,0.993 L0.8,0.995 L0.8333,0.997 L0.8667,0.998 L0.9,0.999 L0.9333,1 L0.9667,1 L1.0,1",
  );
  gsap.defaults({ ease: "reveal", duration: 0.8 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Recalculate trigger positions once fonts and images have settled.
  const refresh = () => ScrollTrigger.refresh();
  window.addEventListener("load", refresh);
  document.fonts?.ready.then(refresh);
  registered = true;
}

/** Shared timings, so every reveal, heading and transition feels the same. */
export const MOTION = {
  press: 0.15, // press feedback (matches CSS --dur-press)
  fast: 0.25, // micro-interactions
  base: 0.5, // drawers, overlays, layout changes
  reveal: 0.8, // content entering
  heading: 0.9, // headline word reveals
  stagger: 0.06,
  wordStagger: 0.04,
  distance: 24, // px content travels while revealing
  start: "top 85%", // when reveals fire
};

/** Media conditions used with gsap.matchMedia() everywhere. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 900px) and (prefers-reduced-motion: no-preference)",
  mobile: "(max-width: 899px) and (prefers-reduced-motion: no-preference)",
};

/** True if the element is already on screen (so it should not be hidden and re-revealed). */
export function inView(el: Element) {
  const r = el.getBoundingClientRect();
  return r.top < window.innerHeight * 0.85 && r.bottom > 0;
}

/** Hero intro waits for the first-visit loader to finish. */
export function afterIntro(cb: () => void) {
  if (document.documentElement.dataset.loading === "1") {
    window.addEventListener("mag:intro-done", cb, { once: true });
  } else cb();
}

export { gsap, ScrollTrigger, SplitText, Flip, useGSAP };
