"use client";
import { VariantPicker } from "@/components/product/VariantPicker";
import Image from "@/components/ui/storefront-image";
import { useEffect, useRef, useState } from "react";
import type { Product } from "../../lib/commerce/types";
import type { Coupon } from "@/lib/types";
import { useProductVariant } from "@/components/product/ProductSelection";
import { useRecent, useWishlist } from "../../lib/cart";
import { useLocale } from "../providers";
import { useStorefrontSettings } from "../runtime";
import { Price } from "../ui/price";
import { AddToBag } from "../add-to-bag";
import { IconHeart, IconTruck, IconReturn, IconSeal } from "../ui/icons";
import { DispatchCountdown } from "./dispatch";
import { PdpOffers } from "@/components/blocks/PdpOffers";
import { money } from "../../lib/format";
import { waLink } from "../whatsapp";
export function BuyBox({
  product: p,
  coupons = [],
}: {
  product: Product;
  coupons?: Coupon[];
}) {
  const { t, locale } = useLocale();
  const settings = useStorefrontSettings();
  const { variant, select } = useProductVariant(p.source);
  const [qty, setQty] = useState(1),
    [sticky, setSticky] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { slugs, toggle } = useWishlist();
  const push = useRecent((s) => s.push);
  useEffect(() => push(p.slug), [p.slug, push]);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) =>
      setSticky(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const price = variant?.price ?? p.price;
  const saved = slugs.includes(p.slug);
  const promise =
    locale === "ar" ? settings.deliveryTextAr : settings.deliveryText;
  const returns =
    locale === "ar" ? settings.returnsTextAr : settings.returnsText;
  return (
    <>
      <div style={{ display: "grid", gap: 8 }}>
        <Price price={price} original={p.originalPrice} size="lg" />
        <span className="small muted">{t.product.vat}</span>
      </div>
      {p.source.variants.length > 1 && (
        <VariantPicker
          product={p.source}
          variant={variant}
          onSelect={select}
          ar={locale === "ar"}
        />
      )}
      {p.inStock ? (
        <div className="pdp-buy" ref={ref}>
          <div
            className="qty"
            style={{ height: 52 }}
            aria-label={t.product.quantity}
          >
            <button
              type="button"
              disabled={qty <= 1}
              aria-label="−"
              onClick={() => setQty((n) => Math.max(1, n - 1))}
            >
              −
            </button>
            <span>{qty}</span>
            <button
              type="button"
              disabled={qty >= 20}
              aria-label="+"
              onClick={() => setQty((n) => Math.min(20, n + 1))}
            >
              +
            </button>
          </div>
          <AddToBag slug={p.slug} variantId={variant?.id} qty={qty} />
          <button
            type="button"
            className="pdp-wish"
            aria-pressed={saved}
            aria-label={
              saved ? t.product.wishlistRemove : t.product.wishlistAdd
            }
            onClick={() => toggle(p.slug)}
          >
            <IconHeart filled={saved} />
          </button>
        </div>
      ) : (
        <div className="soldout-panel">
          <p className="soldout-title">{t.ux.soldOut}</p>
          <a
            className="link"
            href={waLink(p.name)}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.product.askWhatsapp}
          </a>
        </div>
      )}
      {p.inStock && <DispatchCountdown />}
      {settings.showDeliveryPromise && (
        <div className="pdp-assure">
          <div>
            <IconTruck />
            <span>
              {promise}
              {settings.freeShippingEnabled && (
                <>
                  {" "}
                  · {locale === "ar"
                    ? "توصيل مجاني من"
                    : "Free delivery from"}{" "}
                  {money(settings.freeShippingMinimum, locale)}
                </>
              )}
            </span>
          </div>
          <div>
            <IconReturn />
            {returns}
          </div>
          <div>
            <IconSeal />
            {t.product.authentic}
          </div>
        </div>
      )}
      <PdpOffers
        slug={p.slug}
        quantity={qty}
        price={price}
        coupons={coupons}
        locale={locale}
      />
      <a
        href={waLink(`${p.name}: `)}
        className="link"
        target="_blank"
        rel="noopener noreferrer"
      >
        {t.product.askWhatsapp}
      </a>
      {p.inStock && (
        <div
          className={`sticky-buy${sticky ? " is-visible" : ""}`}
          aria-hidden={!sticky}
          inert={!sticky}
        >
          {p.images[0] && (
            <Image src={p.images[0]} alt="" width={44} height={54} />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontWeight: 500,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {p.name}
            </div>
            <Price price={price} original={p.originalPrice} />
          </div>
          <AddToBag
            slug={p.slug}
            variantId={variant?.id}
            qty={qty}
            className="btn btn-primary"
          />
        </div>
      )}
    </>
  );
}
