"use client";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useEffect, useState } from "react";
import { useCart, cartTotals } from "@/features/design/lib/cart";
import { useBagQuote } from "../lib/use-bag-quote";
import { SamplePicker } from "@/components/blocks/SamplePicker";
import { PdpOffers } from "@/components/blocks/PdpOffers";
import { useCatalog } from "@/features/design/components/runtime";
import { money } from "@/features/design/lib/format";
import { useLocale } from "./providers";
import { Price } from "./ui/price";
import { FreeShippingBar } from "./bag-drawer";
import { ProductCard } from "./product-card";
import { EmptyState } from "./ui/empty-state";
import { productHref } from "@/features/design/lib/commerce/href";

export function BagPage() {
  const pricing = useBagQuote();
  const { getProduct, getBestSellers } = useCatalog();
  const { t, locale, href } = useLocale();
  const { lines, setQty, remove, giftWrap } = useCart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="section" />;
  const totals = cartTotals(lines, giftWrap);
  return (
    <div className="container section-sm">
      <h1 className="h1" style={{ marginBottom: 32 }}>
        {t.bag.title}
      </h1>
      {!lines.length ? (
        <>
          <EmptyState title={t.ux.emptyBagTitle} line={t.ux.emptyBagLine}>
            <Link
              href={href("/shop?sort=best-selling")}
              className="btn btn-primary"
            >
              {t.bag.emptyCta}
            </Link>
          </EmptyState>
          <h2 className="h2" style={{ margin: "64px 0 32px" }}>
            {t.home.bestTitle}
          </h2>
          <div className="grid-products">
            {getBestSellers(4).map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </>
      ) : (
        <div className="checkout" style={{ paddingTop: 0 }}>
          <div>
            <FreeShippingBar subtotal={totals.subtotal} />
            {lines.map((l) => {
              const p = getProduct(l.slug, l.variantId);
              if (!p) return null;
              return (
                <div
                  key={`${l.slug}:${l.variantId ?? ""}`}
                  className="line-item"
                >
                  {p.images[0] && (
                    <Image src={p.images[0]} alt="" width={76} height={96} />
                  )}
                  <div
                    style={{ display: "grid", gap: 6, alignContent: "start" }}
                  >
                    <Link
                      href={href(productHref(p))}
                      style={{ fontWeight: 500 }}
                    >
                      {p.name}
                    </Link>
                    <span className="small muted">
                      {t.concentrations[p.concentration] ?? p.concentration}
                      {p.size ? ` · ${p.size}` : ""}
                    </span>
                    <div className="qty">
                      <button
                        type="button"
                        aria-label="−"
                        onClick={() => setQty(l.slug, l.qty - 1, l.variantId)}
                      >
                        −
                      </button>
                      <span>{l.qty}</span>
                      <button
                        type="button"
                        aria-label="+"
                        onClick={() => setQty(l.slug, l.qty + 1, l.variantId)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      justifyItems: "end",
                      alignContent: "space-between",
                    }}
                  >
                    <Price
                      price={p.price * l.qty}
                      original={
                        p.originalPrice ? p.originalPrice * l.qty : null
                      }
                    />
                    <button
                      type="button"
                      className="small muted"
                      style={{ textDecoration: "underline" }}
                      onClick={() => remove(l.slug, l.variantId)}
                    >
                      {t.bag.remove}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="summary-box order-summary">
            <SamplePicker subtotal={pricing.quote?.subtotal ?? 0} />
            <PdpOffers
              slug=""
              price={pricing.quote?.subtotal ?? 0}
              coupons={[]}
              locale={locale}
            />
            {pricing.quote && (
              <div className="row">
                <span>{locale === "ar" ? "التوصيل" : "Delivery"}</span>
                <span>{money(pricing.quote.shipping, locale)}</span>
              </div>
            )}
            <div aria-live="polite">
              {pricing.error && (
                <p role="alert">
                  {pricing.error}{" "}
                  <button
                    type="button"
                    className="link"
                    onClick={pricing.retry}
                  >
                    {locale === "ar" ? "إعادة المحاولة" : "Retry"}
                  </button>
                </p>
              )}
              {pricing.issues.map((issue) => (
                <p role="alert" key={`${issue.slug}:${issue.variantId}`}>
                  {issue.title} · {t.ux.soldOut}
                </p>
              ))}
              {pricing.quote &&
                pricing.quote.subtotal <
                  (pricing.quote.minimumOrderValue ?? 0) && (
                  <p role="alert">
                    {locale === "ar" ? "الحد الأدنى للطلب" : "Minimum order"}:{" "}
                    {money(pricing.quote.minimumOrderValue ?? 0, locale)}
                  </p>
                )}
            </div>
            <div className="row">
              <span>{t.bag.subtotal}</span>
              <span>{money(totals.subtotal, locale)}</span>
            </div>
            {totals.savings > 0 && (
              <div className="row" style={{ color: "var(--color-primary)" }}>
                <span>{t.bag.savings}</span>
                <span>{money(totals.savings, locale)}</span>
              </div>
            )}
            <div
              className="row"
              style={{ fontWeight: 500, fontSize: 20, marginTop: 12 }}
            >
              <span>{t.bag.total}</span>
              <span>
                {pricing.quote ? money(pricing.quote.total, locale) : "…"}
              </span>
            </div>
            <Link
              href={href("/checkout")}
              className="btn btn-primary btn-block"
              aria-disabled={pricing.blocked}
              onClick={(e) => {
                if (pricing.blocked) e.preventDefault();
              }}
              style={{ marginTop: 20 }}
            >
              {t.bag.checkout}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
