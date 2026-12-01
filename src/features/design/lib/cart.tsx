"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCart as useRealCart } from "@/lib/cart";
import { useWishlist as useRealWishlist } from "@/lib/wishlist";
import { useRouter } from "@/i18n/navigation";
import { usePathname } from "next/navigation";
import { useCatalog } from "../components/runtime";
export interface DesignCartLine {
  slug: string;
  variantId?: string;
  qty: number;
  unitPrice: number;
  originalPrice: number | null;
}
export function useCart<T = ReturnType<typeof useCartValue>>(
  selector?: (s: ReturnType<typeof useCartValue>) => T,
): T {
  const value = useCartValue();
  return (selector ? selector(value) : value) as T;
}
function useCartValue() {
  const real = useRealCart();
  const catalog = useCatalog();
  const lines = real.lines.map((l) => {
    const p = catalog.getProduct(l.productSlug, l.variantId);
    return {
      slug: l.productSlug,
      variantId: l.variantId,
      qty: l.qty,
      unitPrice: p?.price ?? 0,
      originalPrice: p?.originalPrice ?? null,
    };
  });
  return {
    ...real,
    lines,
    open: catalog.open,
    setOpen: catalog.setOpen,
    giftWrap: false,
    add: (slug: string, qty = 1, variantId?: string) => {
      const p = catalog.getProduct(slug, variantId);
      if (!p?.inStock) return;
      real.add({ productSlug: slug, variantId: variantId ?? p.variantId, qty });
      catalog.setOpen(true);
    },
    setQty: (slug: string, qty: number, variantId?: string) =>
      real.setQty(slug, variantId, qty),
    remove: (slug: string, variantId?: string) => real.remove(slug, variantId),
  };
}
export function cartTotals(lines: DesignCartLine[], _giftWrap = false) {
  let subtotal = 0,
    savings = 0,
    count = 0;
  for (const l of lines) {
    subtotal += l.unitPrice * l.qty;
    savings +=
      Math.max(0, (l.originalPrice ?? l.unitPrice) - l.unitPrice) * l.qty;
    count += l.qty;
  }
  return { subtotal, savings, count, total: subtotal };
}
export function useWishlist<T = ReturnType<typeof useWishValue>>(
  selector?: (s: ReturnType<typeof useWishValue>) => T,
): T {
  const value = useWishValue();
  return (selector ? selector(value) : value) as T;
}
function useWishValue() {
  const real = useRealWishlist();
  const router = useRouter();
  const pathname = usePathname();
  return {
    slugs: real.ids,
    toggle: async (slug: string) => {
      const result = await real.toggle(slug);
      if (result === "login")
        router.push(
          `/account/login?next=${encodeURIComponent(pathname.replace(/^\/(en|ar)(?=\/)/, "") + window.location.search)}`,
        );
      return result;
    },
  };
}
export function useRecent<T = ReturnType<typeof useRecentValue>>(
  selector?: (s: ReturnType<typeof useRecentValue>) => T,
): T {
  const value = useRecentValue();
  return (selector ? selector(value) : value) as T;
}
function useRecentValue() {
  const [slugs, setSlugs] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => {
      try {
        const v = JSON.parse(localStorage.getItem("misk-recent") ?? "[]");
        if (Array.isArray(v))
          setSlugs(v.filter((x) => typeof x === "string").slice(0, 8));
      } catch {}
    };
    sync();
    window.addEventListener("misk-recent-change", sync);
    return () => window.removeEventListener("misk-recent-change", sync);
  }, []);
  const push = useCallback((slug: string) => {
    try {
      const previous = JSON.parse(localStorage.getItem("misk-recent") ?? "[]");
      if (Array.isArray(previous) && previous[0] === slug) return;
      const next = [
        slug,
        ...(Array.isArray(previous) ? previous : []).filter(
          (x) => typeof x === "string" && x !== slug,
        ),
      ].slice(0, 8);
      localStorage.setItem("misk-recent", JSON.stringify(next));
      window.dispatchEvent(new Event("misk-recent-change"));
    } catch {}
  }, []);
  return useMemo(() => ({ slugs, push }), [slugs, push]);
}
