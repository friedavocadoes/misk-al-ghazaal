"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { INITIAL_LOADING_EXCLUDED } from "@/lib/initial-loading";

/** Document handoff: initial screen → available shell/skeleton → page.
 * Never turns on after hydration or replays during client navigation. */
export function InitialLoader({ ar = false }: { ar?: boolean }) {
  const [finished, setFinished] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    let frame = 0;
    let observer: MutationObserver | undefined;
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
    const check = () => {
      const main = document.querySelector("#main");
      // Streamed Suspense content may exist in a hidden staging container first.
      if (!main?.getClientRects().length) return;
      observer?.disconnect();
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(finish); });
    };
    observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    check();
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); };
  }, [pathname]);
  if (finished) return null;
  return <div id="initial-loading-screen" role="status" aria-live="polite">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/logos/badge-teal.svg" width="76" height="90" alt="" />
    <span>{ar ? "جارٍ التحميل…" : "Loading…"}</span>
  </div>;
}
