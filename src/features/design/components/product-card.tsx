"use client";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useRef } from "react";
import type { Product } from "@/features/design/lib/commerce/types";
import { productHref } from "@/features/design/lib/commerce/href";
import { useCart, useWishlist } from "@/features/design/lib/cart";
import { useLocale } from "./providers";
import { Price, Rating } from "./ui/price";
import { IconHeart, IconPlus } from "./ui/icons";
import { ImageFallback } from "./ui/empty-state";
import { fmt } from "./providers";

export { productHref };

export function ProductCard({
  product: p,
  priority,
}: {
  product: Product;
  priority?: boolean;
}) {
  const { t, href } = useLocale();
  const add = useCart((s) => s.add);
  const { slugs, toggle } = useWishlist();
  const media = useRef<HTMLDivElement>(null);
  const saved = slugs.includes(p.slug);
  const [main, alt] = p.images;

  return (
    <article
      className={`card${p.inStock ? "" : " is-soldout"}`}
      data-reveal
      data-flip-id={p.slug}
    >
      <div className="card-media-wrap">
        <Link href={href(productHref(p))} aria-label={p.name}>
          <div className="card-media" ref={media}>
            {!main && <ImageFallback label={t.ux.noImage} />}
            {main && (
              <Image
                src={main}
                alt={p.name}
                fill
                sizes="(min-width:1200px) 25vw, (min-width:768px) 33vw, 50vw"
                className={`main${alt ? " has-alt" : ""}`}
                priority={priority}
              />
            )}
            {alt && (
              <Image
                src={alt}
                alt=""
                fill
                sizes="(min-width:1200px) 25vw, 50vw"
                className="alt"
              />
            )}
          </div>
        </Link>
        {!p.inStock ? <span className="card-flag">{t.ux.soldOut}</span> : null}
        <button
          type="button"
          className="icon-btn card-wish"
          aria-pressed={saved}
          aria-label={saved ? t.product.wishlistRemove : t.product.wishlistAdd}
          onClick={() => toggle(p.slug)}
        >
          <IconHeart filled={saved} />
        </button>
      </div>
      <div className="card-body">
        <span className="card-meta">
          {t.concentrations[p.concentration] ?? p.concentration}
          {p.size ? ` · ${p.size}` : ""}
        </span>
        <Link href={href(productHref(p))} className="card-name">
          {p.name}
        </Link>
        <Rating value={p.rating} count={p.reviewCount} />
        {/* List view only: stock note as text under the name (grid shows it as a flag on the photo) */}

        <Price price={p.price} original={p.originalPrice} />
        <div className="card-actions">
          {/* List view only: save sits beside Add, off the photo */}
          <button
            type="button"
            className="icon-btn card-wish-row"
            aria-pressed={saved}
            aria-label={
              saved ? t.product.wishlistRemove : t.product.wishlistAdd
            }
            onClick={() => toggle(p.slug)}
          >
            <IconHeart filled={saved} />
          </button>
          {/* Add to bag sits under the price, always visible (owner, 27 Nov) */}
          {p.inStock && (
            <button
              type="button"
              className="btn btn-primary card-add in-body"
              data-label={t.product.addToBag}
              aria-label={`${t.product.quickAdd}: ${p.name}`}
              onClick={() => add(p.slug, 1, p.variantId)}
            >
              <IconPlus />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
