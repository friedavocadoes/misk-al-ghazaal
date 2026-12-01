'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useDialog } from '@/lib/use-dialog';
import { EmptyState } from './ui/empty-state';
import { useCart, cartTotals, GIFT_WRAP_PRICE } from '@/lib/cart';
import { getProduct, getRitualPartner } from '@/lib/commerce';
import { config } from '@/lib/config';
import { money } from '@/lib/format';
import { gsap, MOTION } from '@/lib/gsap';
import { useLocale, fmt } from './providers';
import { Price } from './ui/price';
import { IconClose, IconPlus } from './ui/icons';
import { productHref } from '@/lib/commerce/href';

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const { t, locale } = useLocale();
  const left = Math.max(0, config.freeShippingThreshold - subtotal);
  const pct = Math.min(100, (subtotal / config.freeShippingThreshold) * 100);
  return (
    <div>
      <p className="small" style={{ margin: 0 }}>
        {left > 0 ? fmt(t.bag.freeShippingLeft, { amount: money(left, locale) }) : t.bag.freeShippingDone}
      </p>
      <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function BagDrawer() {
  const { t, locale, href } = useLocale();
  const { lines, open, setOpen, setQty, remove, giftWrap, setGiftWrap, add } = useCart();
  const panel = useRef<HTMLDivElement>(null);
  useDialog(panel, open, () => setOpen(false));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || !panel.current) return;
    const fromX = locale === 'ar' ? '-100%' : '100%';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(panel.current, { x: fromX }, { x: 0, duration: MOTION.base });
    }
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [open, locale, setOpen]);

  if (!mounted || !open) return null;
  const totals = cartTotals(lines, giftWrap);
  const first = lines[0] ? getProduct(lines[0].slug) : undefined;
  const upsell = first ? getRitualPartner(first) : undefined;
  const showUpsell = upsell && !lines.some((l) => l.slug === upsell.slug);
  const per = money(Math.ceil((totals.total / config.installments) * 100) / 100, locale);

  return (
    <>
      <div className="overlay" onClick={() => setOpen(false)} />
      <div ref={panel} className="drawer" data-lenis-prevent role="dialog" aria-modal="true" aria-label={t.bag.title} tabIndex={-1}>
        <div className="drawer-head">
          <strong style={{ fontWeight: 500, fontSize: 'max(18px, var(--fs-min-desktop, 0px))' }}>
            {t.bag.title} ({totals.count})
          </strong>
          <button type="button" className="icon-btn" aria-label={t.nav.close} onClick={() => setOpen(false)}>
            <IconClose />
          </button>
        </div>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <EmptyState title={t.ux.emptyBagTitle} line={t.ux.emptyBagLine}>
              <Link href={href('/shop?sort=best-selling')} className="btn btn-primary" onClick={() => setOpen(false)}>
                {t.bag.emptyCta}
              </Link>
            </EmptyState>
          ) : (
            <>
              <FreeShippingBar subtotal={totals.subtotal} />
              <div style={{ marginTop: 8 }}>
                {lines.map((l) => {
                  const p = getProduct(l.slug);
                  if (!p) return null;
                  return (
                    <div key={l.slug} className="line-item">
                      {p.images[0] && <Image src={p.images[0]} alt="" width={76} height={96} />}
                      <div style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
                        <Link href={href(productHref(p))} onClick={() => setOpen(false)} style={{ fontWeight: 500 }}>
                          {p.name}
                        </Link>
                        <span className="small muted">
                          {t.concentrations[p.concentration] ?? p.concentration}
                          {p.size ? ` · ${p.size}` : ''}
                        </span>
                        <div className="qty" aria-label={t.product.quantity}>
                          <button type="button" aria-label="−" onClick={() => setQty(l.slug, l.qty - 1)}>−</button>
                          <span>{l.qty}</span>
                          <button type="button" aria-label="+" onClick={() => setQty(l.slug, l.qty + 1)}>+</button>
                        </div>
                      </div>
                      <div style={{ display: 'grid', justifyItems: 'end', alignContent: 'space-between' }}>
                        <Price price={p.price * l.qty} original={p.originalPrice ? p.originalPrice * l.qty : null} />
                        <button type="button" className="small muted" onClick={() => remove(l.slug)} style={{ textDecoration: 'underline' }}>
                          {t.bag.remove}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {showUpsell && upsell && (
                <div style={{ marginTop: 24 }}>
                  <p className="eyebrow">{t.bag.upsell}</p>
                  <div className="line-item" style={{ borderBottom: 0, alignItems: 'center' }}>
                    {upsell.images[0] && <Image src={upsell.images[0]} alt="" width={76} height={96} />}
                    <div>
                      <div style={{ fontWeight: 500 }}>{upsell.name}</div>
                      <Price price={upsell.price} original={upsell.originalPrice} />
                    </div>
                    <button type="button" className="card-add" style={{ position: 'static' }} aria-label={`${t.product.quickAdd}: ${upsell.name}`} onClick={() => add(upsell.slug)}>
                      <IconPlus />
                    </button>
                  </div>
                </div>
              )}
              <label className="toggle-row">
                <input type="checkbox" className="check" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} />
                {fmt(t.bag.giftWrap, { amount: money(GIFT_WRAP_PRICE, locale) })}
              </label>
            </>
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot">
            {totals.savings > 0 && (
              <div className="row small" style={{ color: 'var(--color-primary)' }}>
                <span>{t.bag.savings}</span>
                <span>{money(totals.savings, locale)}</span>
              </div>
            )}
            <div className="row" style={{ fontWeight: 500, fontSize: 'max(18px, var(--fs-min-desktop, 0px))' }}>
              <span>{t.bag.total}</span>
              <span>{money(totals.total, locale)}</span>
            </div>
            <p className="small muted" style={{ margin: '4px 0 14px' }}>
              {fmt(t.product.installments, { n: config.installments, amount: per })}
            </p>
            <Link href={href('/checkout')} className="btn btn-primary btn-block" onClick={() => setOpen(false)}>
              {t.bag.checkout}
            </Link>
            <Link href={href('/bag')} className="link small" onClick={() => setOpen(false)} style={{ display: 'table', margin: '14px auto 0' }}>
              {t.bag.viewBag}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
