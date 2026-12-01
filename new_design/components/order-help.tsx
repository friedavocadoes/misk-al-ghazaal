'use client';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { findOrder, requestReturn, useAccount, type AccountOrder } from '@/lib/account';
import { getProduct } from '@/lib/commerce';
import { config } from '@/lib/config';
import { useLocale, fmt } from './providers';
import { EmptyState } from './ui/empty-state';
import { waLink } from './whatsapp';
import { Field } from './account/auth';
import { StatusTimeline, OrderLines, StatusChip, dateLabel } from './account/orders';

function DemoHint() {
  return config.showDrafts ? (
    <p className="small muted demo-note"><span className="draft-flag">DEMO</span> MAG-104233 · 50 123 4567</p>
  ) : null;
}

/** Order number + mobile lookup, shared by tracking and returns. */
function OrderLookup({ cta, onFound }: { cta: string; onFound: (o: AccountOrder) => void }) {
  const { t } = useLocale();
  const tr = t.more.track;
  const params = useSearchParams();
  const [id, setId] = useState(params.get('order') ?? '');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState<Record<string, string | null>>({});
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="lookup"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const next = { id: id.trim() ? null : t.more.acct.errors.required, phone: phone.trim() ? null : t.more.acct.errors.required };
        setErr(next);
        setNotFound(false);
        if (next.id || next.phone) return;
        setBusy(true);
        const r = await findOrder(id, phone);
        setBusy(false);
        if (r.ok && r.data) onFound(r.data);
        else setNotFound(true);
      }}
    >
      <div className="field-row two">
        <Field id="lk-id" label={tr.orderNo} hint={tr.orderHint} placeholder="MAG-000000" autoCapitalize="characters" value={id} onChange={(e) => setId(e.target.value)} error={err.id} />
        <Field id="lk-phone" label={t.more.acct.phone} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} error={err.phone} />
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : cta}</button>
      <DemoHint />
      {notFound && (
        <div className="notice" role="alert">
          <strong>{tr.notFound}</strong>
          <p className="small" style={{ margin: 0 }}>{tr.notFoundLine}</p>
          <a href={waLink(`Order ${id}`)} className="link small" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      )}
    </form>
  );
}

export function TrackOrder() {
  const { t, locale } = useLocale();
  const tr = t.more.track;
  const [order, setOrder] = useState<AccountOrder | null>(null);
  return (
    <div className="help-page">
      <header className="help-head">
        <h1 className="h1">{tr.title}</h1>
        <p className="lead muted">{tr.lead}</p>
      </header>
      {!order ? (
        <OrderLookup cta={tr.find} onFound={setOrder} />
      ) : (
        <div className="track-result">
          <div className="summary-box track-card">
            <div className="row" style={{ alignItems: 'center' }}>
              <p className="eyebrow" style={{ margin: 0 }}>{t.more.acct.order} {order.id}</p>
              <StatusChip status={order.status} />
            </div>
            {order.eta && order.status !== 'delivered' && (
              <p className="track-eta"><span className="small muted">{tr.eta}</span><strong>{dateLabel(order.eta, locale)}</strong></p>
            )}
            {order.courier && <p className="small muted" style={{ margin: 0 }}>{tr.courier}: {order.courier}</p>}
            <StatusTimeline order={order} />
          </div>
          <OrderLines order={order} />
          <div className="row-actions">
            <a href={waLink(`Order ${order.id}`)} className="btn btn-primary" target="_blank" rel="noopener noreferrer">{tr.help}</a>
            <button type="button" className="btn btn-secondary" onClick={() => setOrder(null)}>{tr.another}</button>
          </div>
        </div>
      )}
    </div>
  );
}

type Reason = 'changed' | 'damaged' | 'wrong' | 'gift' | 'other';

export function ReturnFlow() {
  const { t, href } = useLocale();
  const r = t.more.returns;
  const [step, setStep] = useState(0);
  const [order, setOrder] = useState<AccountOrder | null>(null);
  const [items, setItems] = useState<string[]>([]);
  const [reason, setReason] = useState<Reason>('changed');
  const [method, setMethod] = useState<'pickup' | 'dropoff'>('pickup');
  const [returnId, setReturnId] = useState('');
  const [busy, setBusy] = useState(false);
  const steps = [r.step1, r.step2, r.step3, r.step4];
  return (
    <div className="help-page">
      <header className="help-head">
        <h1 className="h1">{r.title}</h1>
        <p className="lead muted">{r.lead}</p>
        <Link href={href('/shipping-returns')} className="link small">{r.policy}</Link>
      </header>
      <ol className="stepper" aria-label={r.title}>
        {steps.map((s, i) => (
          <li key={s} className={i < step ? 'is-done' : i === step ? 'is-on' : ''} aria-current={i === step ? 'step' : undefined}>
            <span className="step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{s}
          </li>
        ))}
      </ol>

      {step === 0 && <OrderLookup cta={r.next} onFound={(o) => { setOrder(o); setItems(o.lines.map((l) => l.slug)); setStep(1); }} />}

      {step === 1 && order && (
        <form className="return-step" onSubmit={(e) => { e.preventDefault(); if (items.length) setStep(2); }}>
          <fieldset className="plain">
            <legend className="h3">{r.which}</legend>
            {order.lines.map((l) => {
              const p = getProduct(l.slug);
              return (
                <label key={l.slug} className="return-item">
                  <input type="checkbox" className="check" checked={items.includes(l.slug)} onChange={(e) => setItems(e.target.checked ? [...items, l.slug] : items.filter((x) => x !== l.slug))} />
                  <span className="order-thumb">{p?.images[0] && <Image src={p.images[0]} alt="" width={56} height={70} />}</span>
                  <span>{p?.name ?? l.slug} <span className="small muted">× {l.qty}</span></span>
                </label>
              );
            })}
          </fieldset>
          <div className="field">
            <label htmlFor="rt-reason">{r.reason}</label>
            <select id="rt-reason" className="input" value={reason} onChange={(e) => setReason(e.target.value as Reason)}>
              {(Object.keys(r.reasons) as Reason[]).map((k) => <option key={k} value={k}>{r.reasons[k]}</option>)}
            </select>
          </div>
          <p className="notice small">{r.opened}</p>
          <button className="btn btn-primary" type="submit" disabled={!items.length}>{r.next}</button>
        </form>
      )}

      {step === 2 && order && (
        <form
          className="return-step"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const res = await requestReturn(order.id, items, reason, method);
            setBusy(false);
            if (res.ok && res.data) { setReturnId(res.data); setStep(3); }
          }}
        >
          <fieldset className="plain pay-options">
            <legend className="h3">{r.method}</legend>
            {(['pickup', 'dropoff'] as const).map((m) => (
              <label key={m} className="pay-option">
                <input type="radio" name="rt-method" checked={method === m} onChange={() => setMethod(m)} />
                <span>{r[m]}</span>
              </label>
            ))}
          </fieldset>
          <p className="small muted">{r.refundTo}</p>
          <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? t.common.loading : r.submit}</button>
        </form>
      )}

      {step === 3 && (
        <EmptyState title={r.doneTitle} line={fmt(r.doneLine, { id: returnId })}>
          <Link href={href('/shop')} className="btn btn-primary">{t.nav.shopAll}</Link>
          <a href={waLink(`Return ${returnId}`)} className="btn btn-secondary" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </EmptyState>
      )}
    </div>
  );
}

export function EmailPrefs() {
  const { t } = useLocale();
  const p = t.more.prefs;
  const { prefs, setPrefs } = useAccount();
  const [v, setV] = useState(prefs);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="help-page">
      <header className="help-head">
        <h1 className="h1">{p.title}</h1>
        <p className="lead muted">{p.lead}</p>
      </header>
      <form
        className="summary-box settings-block"
        onSubmit={(e) => {
          e.preventDefault();
          // INTEGRATION POINT: save to the email / CRM platform for the address in the link.
          setPrefs(v);
          setMsg(p.saved);
        }}
      >
        {(Object.keys(v) as (keyof typeof v)[]).map((k) => (
          <label key={k} className="toggle-row">
            <span><strong>{p.topics[k]}</strong><span className="small muted">{p.topicsLine[k]}</span></span>
            <input type="checkbox" role="switch" className="switch" checked={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.checked })} />
          </label>
        ))}
        <div className="row-actions">
          <button type="submit" className="btn btn-primary">{p.save}</button>
          <button type="button" className="link small" onClick={() => { const off = { ...v, launches: false, offers: false, journal: false }; setV(off); setPrefs(off); setMsg(p.unsubscribed); }}>{p.unsubscribeAll}</button>
        </div>
        {msg && <p role="status" className="small" style={{ margin: 0, color: 'var(--color-primary)' }}>{msg}</p>}
      </form>
    </div>
  );
}
