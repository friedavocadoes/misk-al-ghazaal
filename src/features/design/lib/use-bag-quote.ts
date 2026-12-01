"use client";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import type { Quote } from "@/lib/types";
import type { CartStockIssue } from "@/lib/pricing";
export function useBagQuote() {
  const { lines } = useCart();
  const key = JSON.stringify(lines);
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${key}:${attempt}`;
  const [state, setState] = useState<{
    key: string;
    quote: Quote | null;
    issues: CartStockIssue[];
    error: string;
  }>({ key: "", quote: null, issues: [], error: "" });
  useEffect(() => {
    const abort = new AbortController();
    if (!lines.length) return;
    void fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: lines.map((l) => ({
          slug: l.productSlug,
          variantId: l.variantId,
          qty: l.qty,
        })),
      }),
      signal: abort.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d.quote)
          throw Error(d.error ?? "Could not calculate your total");
        setState({
          key: requestKey,
          quote: d.quote,
          issues: d.stockIssues ?? [],
          error: "",
        });
      })
      .catch((e) => {
        if (!abort.signal.aborted)
          setState({
            key: requestKey,
            quote: null,
            issues: [],
            error: e instanceof Error ? e.message : "Pricing unavailable",
          });
      });
    return () => abort.abort();
  }, [key, attempt]);
  const current = state.key === requestKey;
  return {
    retry: () => setAttempt((n) => n + 1),
    quote: current ? state.quote : null,
    issues: current ? state.issues : [],
    error: current ? state.error : "",
    loading: lines.length > 0 && !current,
    blocked:
      !current ||
      !!state.error ||
      state.issues.length > 0 ||
      !!(
        state.quote &&
        state.quote.subtotal < (state.quote.minimumOrderValue ?? 0)
      ),
  };
}
