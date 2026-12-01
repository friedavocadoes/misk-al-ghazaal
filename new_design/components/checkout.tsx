'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { track, linesToItems } from '@/lib/analytics';
import { EmptyState } from './ui/empty-state';
import { useCart, cartTotals, GIFT_WRAP_PRICE } from '@/lib/cart';
import { getProduct, placeOrder } from '@/lib/commerce';
import type { OrderInput } from '@/lib/commerce/types';
import { config } from '@/lib/config';
import { money } from '@/lib/format';
import { useLocale, fmt } from './providers';
import { Logo } from './ui/logo';
import { DialCode } from './ui/dial-code';
import { DEFAULT_DIAL, isValidPhone, toE164, localDigits } from '@/lib/phone';
import { IconLock, IconArrowBack } from './ui/icons';

type Field = 'email' | 'phone' | 'name' | 'emirate' | 'area' | 'street';
const SHIPPING_FEE = 20; // TODO: confirm delivery fee below the free threshold (AED)

/** UAE mobile: accepts +971 / 00971 / 971 / 0 prefixes, spaces, dashes and brackets; returns the 9 digits after +971. */
export function uaeMobile(v: string): string {
  return v.replace(/[\s\-().]/g, '').replace(/^(?:\+971|00971|971)/, '').replace(/^0/, '');
}

/** 7hink: live-form-validation-advanced. Validate on blur, then live once touched. */
function validate(f: Field, v: string, t: ReturnType<typeof useLocale>['t']): string | null {
  if (!v.trim()) return t.checkout.errors.required;
  if (f === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return t.checkout.errors.email;
  if (f === 'phone' && !isValidPhone(v)) return t.checkout.errors.phone;
  return null;
}

/** Back to the top of checkout after a step change; works with or without Lenis smooth scroll. */
function scrollTop() {
  requestAnimationFrame(() => {
    const l = (window as unknown as { __lenis?: { scrollTo: (t: number, o?: object) => void } }).__lenis;
    if (l) l.scrollTo(0, { duration: 0.6, force: true });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

export function Checkout() {
  const { t, locale, href } = useLocale();
  const router = useRouter();
  const { lines, giftWrap, setGiftWrap, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  // Express pay only where the device can actually pay that way.
  const [canApplePay, setCanApplePay] = useState(false);
  const [canGooglePay] = useState(false); // INTEGRATION POINT: set from Google Pay's isReadyToPay() once the gateway is connected.
  useEffect(() => {
    try {
      const w = window as unknown as { ApplePaySession?: { canMakePayments: () => boolean } };
      setCanApplePay(!!w.ApplePaySession && w.ApplePaySession.canMakePayments());
    } catch {}
  }, []);
  const [values, setValues] = useState<Record<Field, string>>({ email: '', phone: '', name: '', emirate: '', area: '', street: '' });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [notes, setNotes] = useState('');
  const [slotDay, setSlotDay] = useState(0);
  const [slotWin, setSlotWin] = useState(0);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [pinState, setPinState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [isGift, setIsGift] = useState(false);
  const [message, setMessage] = useState('');
  const [hidePrices, setHidePrices] = useState(true);
  const [payment, setPayment] = useState<OrderInput['payment']>('card');
  const [busy, setBusy] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [dial, setDial] = useState(DEFAULT_DIAL);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && lines.length) track('begin_checkout', { items: linesToItems(lines) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  if (!mounted) return <div className="container section"><h1 className="sr-only">{t.checkout.title}</h1></div>;
  if (!lines.length) {
    return (
      <div className="container section">
        <EmptyState heading="h1" title={t.ux.emptyBagTitle} line={t.checkout.empty}>
          <Link href={href('/shop?sort=best-selling')} className="btn btn-primary">{t.bag.emptyCta}</Link>
        </EmptyState>
      </div>
    );
  }

  const totals = cartTotals(lines, giftWrap);
  const shipping = totals.subtotal >= config.freeShippingThreshold ? 0 : SHIPPING_FEE;
  const grand = totals.total + shipping;
  const err = (f: Field) => (touched[f] ? validate(f, values[f], t) : null);
  const field = (f: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const e = err(f);
    return (
      <div className={`field${e ? ' is-invalid' : touched[f] ? ' is-valid' : ''}`}>
        <label htmlFor={`co-${f}`}>{label}</label>
        <input
          id={`co-${f}`}
          className="input"
          value={values[f]}
          aria-invalid={!!e}
          aria-describedby={e ? `co-${f}-err` : undefined}
          onChange={(ev) => setValues({ ...values, [f]: ev.target.value })}
          onBlur={() => setTouched({ ...touched, [f]: true })}
          {...props}
        />
        {e && <span id={`co-${f}-err`} className="field-error" role="alert">{e}</span>}
      </div>
    );
  };

  // Delivery days: today (until 2 pm), then the next days. Friday is kept; the backend can drop days it can't serve.
  const days = (() => {
    const now = new Date();
    const start = now.getHours() >= 14 ? 1 : 0;
    return Array.from({ length: 4 }, (_, i) => {
      const d = new Date(now); d.setDate(now.getDate() + start + i);
      const n = start + i;
      const label = n === 0 ? t.checkout.slotToday : n === 1 ? t.checkout.slotTomorrow
        : d.toLocaleDateString(locale === 'ar' ? 'ar-AE' : 'en-AE', { weekday: 'short', day: 'numeric', month: 'short' });
      return { iso: d.toISOString().slice(0, 10), label };
    });
  })();
  const findMe = () => {
    if (!('geolocation' in navigator)) { setPinState('error'); return; }
    setPinState('busy');
    navigator.geolocation.getCurrentPosition(
      (p) => { setPin({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); setPinState('idle'); },
      () => setPinState('error'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const STEP1: Field[] = ['name', 'email', 'phone'];
  const goNext = () => {
    setTouched({ ...touched, name: true, email: true, phone: true });
    const bad = STEP1.find((f) => validate(f, values[f], t));
    if (bad) { document.getElementById(`co-${bad}`)?.focus(); return; }
    setStep(2);
    scrollTop();
  };

  const STEP2: Field[] = ['emirate', 'area', 'street'];
  const goPay = () => {
    setTouched({ ...touched, emirate: true, area: true, street: true });
    const bad = STEP2.find((f) => validate(f, values[f], t));
    if (bad) { document.getElementById(`co-${bad}`)?.focus(); return; }
    setStep(3);
    scrollTop();
  };

  const submit = async (pay: OrderInput['payment'] = payment) => {
    const all = Object.fromEntries((Object.keys(values) as Field[]).map((f) => [f, true]));
    setTouched(all);
    const firstBad = (Object.keys(values) as Field[]).find((f) => validate(f, values[f], t));
    if (firstBad && pay !== 'apple-pay' && pay !== 'google-pay') {
      if (STEP2.includes(firstBad)) { setStep(2); setTimeout(() => document.getElementById(`co-${firstBad}`)?.focus(), 50); return; }
      if (STEP1.includes(firstBad)) { setStep(1); setTimeout(() => document.getElementById(`co-${firstBad}`)?.focus(), 50); return; }
      document.getElementById(`co-${firstBad}`)?.focus();
      return;
    }
    setBusy(true);
    // INTEGRATION POINT: Apple Pay / Google Pay / card / Tabby / Tamara sessions are created by the backend.
    const order = await placeOrder({
      lines, payment: pay, total: grand,
      contact: { email: values.email, phone: toE164(dial, values.phone) },
      address: { name: values.name, emirate: values.emirate, area: values.area, street: values.street, notes, pin: pin ?? undefined },
      slot: { day: days[slotDay].iso, window: t.checkout.slots[slotWin] },
      gift: { wrap: giftWrap, message: isGift ? message : undefined, hidePrices: isGift && hidePrices },
    });
    try {
      sessionStorage.setItem('mag-last-order', JSON.stringify(order));
      sessionStorage.setItem('mag-last-order-items', JSON.stringify(linesToItems(lines)));
    } catch {}
    clear();
    router.push(href('/checkout/confirmation'));
  };

  const summary = (
    <div className="summary-box order-summary">
      <h2 className="h3" style={{ marginBottom: 12 }}>{t.checkout.summary}</h2>
      {lines.map((l) => {
        const p = getProduct(l.slug);
        if (!p) return null;
        return (
          <div key={l.slug} className="summary-line">
            {p.images[0] && <Image src={p.images[0]} alt="" width={56} height={68} />}
            <span>{p.name} <span className="muted">× {l.qty}</span></span>
            <span>{money(p.price * l.qty, locale)}</span>
          </div>
        );
      })}
      <div style={{ borderTop: '1px solid var(--color-hairline)', marginTop: 12, paddingTop: 12 }}>
        <div className="row"><span>{t.bag.subtotal}</span><span>{money(totals.subtotal, locale)}</span></div>
        {giftWrap && <div className="row"><span>{t.checkout.gift}</span><span>{money(GIFT_WRAP_PRICE, locale)}</span></div>}
        <div className="row"><span>{t.checkout.shipping}</span><span>{shipping ? money(shipping, locale) : t.checkout.free}</span></div>
        {totals.savings > 0 && <div className="row" style={{ color: 'var(--color-primary)' }}><span>{t.bag.savings}</span><span>{money(totals.savings, locale)}</span></div>}
        <div className="row" style={{ fontWeight: 500, fontSize: 20, marginTop: 12 }}><span>{t.bag.total}</span><span>{money(grand, locale)}</span></div>
        {/* UAE VAT is 5% and prices include it: VAT = total × 5 / 105 */}
        <div className="row small muted" style={{ marginTop: 4 }}><span>{t.checkout.vatIncluded}</span><span>{money(Math.round((grand * 5) / 105 * 100) / 100, locale)}</span></div>
      </div>
    </div>
  );

  return (
    <div className="container">
      <div className="row" style={{ paddingBlock: 20, borderBottom: '1px solid var(--color-hairline)' }}>
        <Link href={href('/bag')} className="link small" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          <IconArrowBack style={{ width: 18 }} /> {t.checkout.back}
        </Link>
        <Logo variant="wordmark" className="header-logo" />
        <span className="small muted" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><IconLock style={{ width: 18 }} /> {t.checkout.secure}</span>
      </div>

      <h1 className="sr-only">{t.checkout.title}</h1>
      <div className="checkout">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 1) goNext(); else if (step === 2) goPay(); else submit();
          }}
          style={{ display: 'grid', gap: 32 }}
        >
          <div className="only-mobile">
            <button type="button" className="chip" aria-expanded={summaryOpen} onClick={() => setSummaryOpen(!summaryOpen)}>
              {t.checkout.showSummary} · {money(grand, locale)}
            </button>
            {summaryOpen && <div style={{ marginTop: 12 }}>{summary}</div>}
          </div>

          <ol className="co-steps" aria-label={t.checkout.title}>
            <li className={step === 1 ? 'is-on' : 'is-done'} aria-current={step === 1 ? 'step' : undefined}>
              <button type="button" onClick={() => { setStep(1); scrollTop(); }} disabled={step === 1}><span>1</span>{t.checkout.contact}</button>
            </li>
            <li className={step === 2 ? 'is-on' : step > 2 ? 'is-done' : ''} aria-current={step === 2 ? 'step' : undefined}>
              <button type="button" onClick={() => { setStep(2); scrollTop(); }} disabled={step <= 2}><span>2</span>{t.checkout.delivery}</button>
            </li>
            <li className={step === 3 ? 'is-on' : ''} aria-current={step === 3 ? 'step' : undefined}>
              <span className="co-steps-label"><span>3</span>{t.checkout.payment}</span>
            </li>
          </ol>

          {step === 1 && (canApplePay || canGooglePay) && (
            <div style={{ display: 'grid', gap: 14 }}>
              <p className="eyebrow" style={{ margin: 0 }}>{t.checkout.express}</p>
              <div className="express">
                {canApplePay && <button type="button" onClick={() => submit('apple-pay')} aria-label="Apple Pay"> Pay</button>}
                {canGooglePay && <button type="button" onClick={() => submit('google-pay')} aria-label="Google Pay">G Pay</button>}
              </div>
              <div className="divider">{t.checkout.or}</div>
            </div>
          )}

          {step === 1 && (
          <section className="checkout-step" style={{ borderBottom: 0 }}>
            <h2>{t.checkout.contact}</h2>
            {field('name', t.checkout.name, { autoComplete: 'name' })}
            {field('email', t.checkout.email, { type: 'email', autoComplete: 'shipping email', inputMode: 'email' })}
            <div className={`field${err('phone') ? ' is-invalid' : touched.phone ? ' is-valid' : ''}`}>
              <label htmlFor="co-phone">{t.checkout.phone}</label>
              <div className="phone-wrap" dir="ltr">
                <DialCode value={dial} onChange={setDial} label={t.common.countryCode} />
                <input
                  id="co-phone" className="input" type="tel" inputMode="tel" autoComplete="shipping tel-national"
                  value={values.phone} aria-invalid={!!err('phone')}
                  onChange={(e) => setValues({ ...values, phone: e.target.value })}
                  onBlur={() => setTouched({ ...touched, phone: true })}
                />
              </div>
              {err('phone') && <span className="field-error" role="alert">{err('phone')}</span>}
            </div>
            <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 8, minHeight: 58, fontSize: 'var(--fs-body)' }}>
              {t.checkout.next}
            </button>
          </section>
          )}

          {step >= 2 && (<>
          <div className="co-recap">
            <div>
              <span className="field-label">{t.checkout.contact}</span>
              <span>{values.name}</span>
              <span className="small muted" dir="ltr">{values.email} · {dial} {localDigits(values.phone)}</span>
            </div>
            <button type="button" className="link small" onClick={() => { setStep(1); scrollTop(); }}>{t.checkout.edit}</button>
          </div>
          {step === 3 && (
            <div className="co-recap">
              <div>
                <span className="field-label">{t.checkout.delivery}</span>
                <span>{[values.street, values.area, values.emirate].filter(Boolean).join(', ')}</span>
                <span className="small muted">{days[slotDay].label} · {t.checkout.slots[slotWin]}{isGift ? ` · ${t.checkout.gift}` : ''}</span>
              </div>
              <button type="button" className="link small" onClick={() => { setStep(2); scrollTop(); }}>{t.checkout.edit}</button>
            </div>
          )}
          {step === 2 && (<>

          <section className="checkout-step">
            <h2><span className="step-num" aria-hidden="true">01</span>{t.checkout.delivery}</h2>
            <div className="field-row two">
              <div className={`field${err('emirate') ? ' is-invalid' : touched.emirate ? ' is-valid' : ''}`}>
                <label htmlFor="co-emirate">{t.checkout.emirate}</label>
                <select
                  id="co-emirate" className="input" autoComplete="shipping address-level1" value={values.emirate}
                  onChange={(e) => setValues({ ...values, emirate: e.target.value })}
                  onBlur={() => setTouched({ ...touched, emirate: true })}
                >
                  <option value="" disabled>—</option>
                  {t.checkout.emirates.map((em) => <option key={em}>{em}</option>)}
                </select>
                {err('emirate') && <span className="field-error" role="alert">{err('emirate')}</span>}
              </div>
              {field('area', t.checkout.area, { autoComplete: 'shipping address-level2' })}
            </div>
            {field('street', t.checkout.street, { autoComplete: 'shipping street-address' })}
            <div className="field">
              <label htmlFor="co-notes">{t.checkout.notes}</label>
              <textarea id="co-notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="field">
              <span className="field-label">{t.checkout.pinTitle}</span>
              {pin ? (
                <div className="pin-set">
                  <span className="pin-dot" aria-hidden="true" />
                  <span><strong>{t.checkout.pinSet}</strong><br /><span className="small muted" dir="ltr">{pin.lat}, {pin.lng}</span></span>
                  <a className="link small" href={`https://maps.google.com/?q=${pin.lat},${pin.lng}`} target="_blank" rel="noopener noreferrer">{t.checkout.pinOpen}</a>
                  <button type="button" className="link small" onClick={() => setPin(null)}>{t.checkout.pinClear}</button>
                </div>
              ) : (
                <button type="button" className="chip pin-btn" onClick={findMe} disabled={pinState === 'busy'}>
                  {pinState === 'busy' ? t.checkout.pinFinding : t.checkout.pinBtn}
                </button>
              )}
              <span className="small muted" role={pinState === 'error' ? 'alert' : undefined}>{pinState === 'error' ? t.checkout.pinError : t.checkout.pinNote}</span>
            </div>
            <fieldset className="plain slot-picker">
              <legend className="field-label">{t.checkout.slotTitle}</legend>
              <div className="slot-row" role="radiogroup" aria-label={t.checkout.slotDay}>
                {days.map((d, i) => (
                  <label key={d.iso} className={`slot${slotDay === i ? ' is-on' : ''}`}>
                    <input type="radio" name="slot-day" className="sr-only" checked={slotDay === i} onChange={() => setSlotDay(i)} />{d.label}
                  </label>
                ))}
              </div>
              <div className="slot-row" role="radiogroup" aria-label={t.checkout.slotTime}>
                {t.checkout.slots.map((w, i) => (
                  <label key={w} className={`slot${slotWin === i ? ' is-on' : ''}`}>
                    <input type="radio" name="slot-win" className="sr-only" checked={slotWin === i} onChange={() => setSlotWin(i)} />{w}
                  </label>
                ))}
              </div>
              <span className="small muted">{t.checkout.slotNote}</span>
            </fieldset>
          </section>

          <section className="checkout-step">
            <h2><span className="step-num" aria-hidden="true">02</span>{t.checkout.gift}</h2>
            <label className="toggle-row"><input type="checkbox" className="check" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />{t.checkout.giftToggle}</label>
            {isGift && (
              <>
                <div className="field">
                  <label htmlFor="co-msg">{t.checkout.giftMessage}</label>
                  <textarea id="co-msg" className="input" maxLength={240} value={message} onChange={(e) => setMessage(e.target.value)} />
                </div>
                <label className="toggle-row"><input type="checkbox" className="check" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} />{t.checkout.hidePrices}</label>
                <label className="toggle-row"><input type="checkbox" className="check" checked={giftWrap} onChange={(e) => setGiftWrap(e.target.checked)} />{fmt(t.bag.giftWrap, { amount: money(GIFT_WRAP_PRICE, locale) })}</label>
              </>
            )}
          </section>

          <button type="submit" className="btn btn-primary btn-block" style={{ minHeight: 58, fontSize: 'var(--fs-body)' }}>
            {t.checkout.nextPay}
          </button>
          </>)}

          {step === 3 && (
          <section className="checkout-step" style={{ borderBottom: 0 }}>
            <h2>{t.checkout.payment}</h2>
            <div className="pay-options" role="radiogroup" aria-label={t.checkout.payment}>
              {([
                ['card', t.checkout.card],
                ['tabby', t.checkout.tabby],
                ['tamara', t.checkout.tamara],
                ['cod', t.checkout.cod],
              ] as const).map(([k, l]) => (
                <label key={k} className="pay-option">
                  <input type="radio" name="pay" value={k} checked={payment === k} onChange={() => setPayment(k)} />
                  {l}
                </label>
              ))}
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={busy} style={{ marginTop: 8, minHeight: 58, fontSize: 'var(--fs-body)' }}>
              {busy ? t.checkout.placing : fmt(t.checkout.place, { amount: money(grand, locale) })}
            </button>
            <div className="pdp-assure" style={{ borderBottom: 0 }}>
              <div><IconLock /> {t.checkout.secure}</div>
              <div className="small muted">{t.product.returns}</div>
            </div>
          </section>
          )}
          </>)}
        </form>
        <aside className="checkout-summary only-desktop">{summary}</aside>
      </div>
    </div>
  );
}
