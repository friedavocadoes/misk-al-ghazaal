"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { INITIAL_LOADING_EXCLUDED } from "@/lib/initial-loading";
import { DrawnMark } from "../ui/mark";
import { gsap, MOTION } from "@/features/design/lib/gsap";

/** Document handoff: initial screen → available shell/skeleton → page.
 * Never turns on after hydration or replays during client navigation. */
export function InitialLoader({ ar = false }: { ar?: boolean }) {
  const [finished, setFinished] = useState(false);
  const [markReady, setMarkReady] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  const markDone = useCallback(() => setMarkReady(true), []);
  const pathname = usePathname();
  useEffect(() => {
    if (finished || document.documentElement.dataset.loading !== "1") return;
    // Original reference timing: start the fade after 1.2s, once the shell is ready.
    const timer = setTimeout(markDone, 1200);
    return () => clearTimeout(timer);
  }, [finished, markDone]);
  useEffect(() => {
    let frame = 0;
    let observer: MutationObserver | undefined;
    let fade: gsap.core.Tween | undefined;
    const finish = () => {
      observer?.disconnect();
      const win = window as Window & { __initialLoadingTimeout?: number };
      clearTimeout(win.__initialLoadingTimeout);
      delete document.documentElement.dataset.loading;
      window.dispatchEvent(new Event("mag:intro-done"));
      setFinished(true);
    };
    if (document.documentElement.dataset.loading !== "1" || INITIAL_LOADING_EXCLUDED.test(pathname)) {
      finish();
      return;
    }
    if (!markReady) return;
    const check = () => {
      const main = document.querySelector("#main");
      // Streamed Suspense content may exist in a hidden staging container first.
      if (!main?.getClientRects().length) return;
      observer?.disconnect();
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
        else fade = gsap.to(el.current, { autoAlpha: 0, duration: MOTION.base, ease: "brand", onComplete: finish });
      }); });
    };
    observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    check();
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); fade?.kill(); };
  }, [pathname, markReady]);
  if (finished) return null;
  return <div id="initial-loading-screen" className="loader" ref={el} role="status" aria-label={ar ? "جارٍ التحميل…" : "Loading…"} onClick={markDone}>
    <DrawnMark onDone={markDone} />
  </div>;
}
