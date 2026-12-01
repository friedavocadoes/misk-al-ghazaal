'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '@/lib/commerce/types';
import { config } from '@/lib/config';
import { money } from '@/lib/format';
import { useRecent, useWishlist } from '@/lib/cart';
import { subscribe } from '@/lib/commerce';
import { useLocale, fmt } from '../providers';
import { Price } from '../ui/price';
import { AddToBag } from '../add-to-bag';
import { IconHeart, IconTruck, IconReturn, IconSeal } from '../ui/icons';
import { waLink } from '../whatsapp';
import { DispatchCountdown } from './dispatch';

export function BuyBox({ product: p }: { product: Product }) {
  const { t, locale } = useLocale();
  const [qty, setQty] = useState(1);
  const sizes = p.sizes ?? [];
  const [sizeIx, setSizeIx] = useState(() => Math.max(0, sizes.findIndex((z) => z.price === p.price)));
  const size = sizes[sizeIx];
  const price = size?.price ?? p.price;
  const original = size ? size.originalPrice ?? null : p.originalPrice;
  const buySlug = size?.slug ?? p.slug;
  const [notify, setNotify] = useState('');
  const [notified, setNotified] = useState(false);
  const [sticky, setSticky] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const { slugs, toggle } = useWishlist();
  const push = useRecent((s) => s.push);
  const saved = slugs.includes(p.slug);
  const per = money(Math.ceil((price / config.installments) * 100) / 100, locale);

  useEffect(() => push(p.slug), [p.slug, push]);
  // Sticky add-to-bag bar after the main button scrolls away.
  useEffect(() => {
    if (!buyRef.current) return;
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(buyRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div style={{ display: 'grid', gap: 8 }}>
        <Price price={price} original={original} size="lg" />
        <span className="small muted">{t.product.vat}</span>
        <span className="small">{fmt(t.product.installments, { n: config.installments, amount: per })}</span>
      </div>

      {sizes.length > 1 && (
        <fieldset className="size-picker">
          <legend className="eyebrow">
            {t.product.size}
            {p.demo && <span className="draft-flag">{t.ux.demo}</span>}
          </legend>
          <div className="size-options">
            {sizes.map((z, i) => (
              <label key={z.label} className={`size-option${i === sizeIx ? ' is-on' : ''}`}>
                <input type="radio" name={`size-${p.slug}`} className="sr-only" checked={i === sizeIx} onChange={() => setSizeIx(i)} />
                <span className="size-label">{z.label}</span>
                <span className="size-price small">{money(z.price, locale)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {p.inStock && p.stock && p.stock <= 5 ? <p className="stock-note">{fmt(t.ux.lowStock, { n: p.stock })}</p> : null}

      {p.inStock ? (
        <div className="pdp-buy" ref={buyRef}>
          <div className="qty" style={{ height: 52 }} aria-label={t.product.quantity}>
            <button type="button" aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
            <span>{qty}</span>
            <button type="button" aria-label="+" onClick={() => setQty(qty + 1)}>+</button>
          </div>
          <AddToBag slug={buySlug} qty={qty} />
          <button type="button" className="pdp-wish" aria-pressed={saved} aria-label={saved ? t.product.wishlistRemove : t.product.wishlistAdd}
            title={saved ? t.product.wishlistRemove : t.product.wishlistAdd} onClick={() => toggle(p.slug)}>
            <IconHeart filled={saved} />
          </button>
        </div>
      ) : (
        <form
          className="soldout-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            await subscribe(notify, 'back-in-stock', p.slug);
            setNotified(true);
          }}
        >
          <p className="soldout-title">{t.ux.soldOut}</p>
          <p className="small muted" style={{ margin: 0 }}>{t.product.notifyMe}</p>
          {notified ? (
            <p role="status">{t.footer.subscribed}</p>
          ) : (
            <>
              <input className="input" type="email" required placeholder={t.footer.email} value={notify} onChange={(e) => setNotify(e.target.value)} aria-label={t.footer.email} />
              <button className="btn btn-primary" type="submit">{t.product.notifyMe}</button>
            </>
          )}
        </form>
      )}

      {p.inStock && <DispatchCountdown />}
      <div className="pdp-assure">
        <div><IconTruck /> {t.product.delivery}</div>
        <div><IconReturn /> {t.product.returns}</div>
        <div><IconSeal /> {t.product.authentic}</div>
      </div>
      <a href={waLink(`${p.name}: `)} target="_blank" rel="noopener noreferrer" className="link" style={{ justifySelf: 'start' }}>
        {t.product.askWhatsapp}
      </a>

      {p.inStock && (
        <div className={`sticky-buy${sticky ? ' is-visible' : ''}`} aria-hidden={!sticky}>
          {p.images[0] && <Image src={p.images[0]} alt="" width={44} height={54} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
            <Price price={price} original={original} />
          </div>
          <AddToBag slug={buySlug} qty={qty} className="btn btn-primary" />
        </div>
      )}
    </>
  );
}
