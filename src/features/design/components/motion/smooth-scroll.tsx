"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "@/features/design/lib/gsap";

/** Keep browser/compositor scrolling independent of React/analytics/animation work.
 * No wheel interception, preventDefault, frame-by-frame scrollTo or document-height cache.
 * GSAP retains its passive scroll-driven visual effects. Drawers use the existing CSS locks.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return null;
}
