'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { getProducts, getProduct, subscribe } from '@/lib/commerce';
import type { Product } from '@/lib/commerce/types';
import { giftCardBalance } from '@/lib/account';
import { productNotes, categoryNotes } from '@/data/notes';
import { glossary } from '@/data/glossary';
import { money } from '@/lib/format';
import { config } from '@/lib/config';
import { useLocale, fmt } from './providers';
import { Field } from './account/auth';
import { EmptyState } from './ui/empty-state';
import { IconCheck, IconClose, IconSearch } from './ui/icons';
import { AddToBag } from './add-to-bag';
import { Logo } from './ui/logo';

/** Email capture used by "coming soon" products. */
function NotifyForm({ topic }: { topic: string }) {
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  if (done) return <p role="status" className="notice">{t.more.discovery.joined}</p>;
  return (
    <form
      className="notify-row"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!/^\S+@\S+\.\S+$/.test(email)) return;
        await subscribe(email, 'newsletter', topic);
        setDone(true);
      }}
    >
      <label htmlFor={`nf-${topic}`} className="sr-only">{t.footer.email}</label>
      <input id={`nf-${topic}`} className="input" type="email" required autoComplete="email" placeholder={t.footer.email} value={email} onChange={(e) => setEmail(e.target.value)} />
      <button type="submit" className="btn btn-primary">{t.more.discovery.join}</button>
    </form>
  );
}

export function DiscoverySet() {
  const { t } = useLocale();
  const d = t.more.discovery;
  const scents = getProducts().filter((p) => p.category !== 'bakhoor' && p.inStock);
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (s: string) => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : picked.length < 5 ? [...picked, s] : picked);
  return (
    <div className="discovery">
      <ol className="how-strip">
        {d.how.map((h, i) => <li key={h}><span className="step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{h}</li>)}
      </ol>
      <div className="discovery-head">
        <h2 className="h2">{d.pick}</h2>
        <p className="eyebrow" aria-live="polite">{fmt(d.picked, { n: picked.length })}</p>
      </div>
      <div className="vial-slots" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => {
          const p = picked[i] ? getProduct(picked[i]) : undefined;
          return <span key={i} className={`vial${p ? ' is-filled' : ''}`}>{p ? p.name : String(i + 1).padStart(2, '0')}</span>;
        })}
      </div>
      <div className="pick-grid">
        {scents.map((p) => {
          const on = picked.includes(p.slug);
          return (
            <button key={p.slug} type="button" className={`pick-card${on ? ' is-on' : ''}`} aria-pressed={on} disabled={!on && picked.length >= 5} onClick={() => toggle(p.slug)}>
              <span className="pick-media">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="160px" />}{on && <span className="pick-check"><IconCheck /></span>}</span>
              <span className="pick-name">{p.name}</span>
            </button>
          );
        })}
      </div>
      <div className="summary-box discovery-foot">
        <p style={{ margin: 0 }}>{d.credit}</p>
        <p className="small muted" style={{ margin: 0 }}>{d.soon}</p>
        <NotifyForm topic="discovery-set" />
      </div>
    </div>
  );
}

export function GiftCards() {
  const { t, locale } = useLocale();
  const g = t.more.giftcards;
  const amounts = [100, 250, 500, 1000];
  const [amount, setAmount] = useState(250);
  const [custom, setCustom] = useState('');
  const [v, setV] = useState({ to: '', contact: '', from: '', message: '', date: '' });
  const [code, setCode] = useState('');
  const [bal, setBal] = useState<string | null>(null);
  const value = custom ? Number(custom) || 0 : amount;
  return (
    <div className="giftcards">
      <div className="giftcard-builder">
        <div className="giftcard-preview" aria-label={g.preview}>
          <Logo variant="horizontal" tone="champagne" alt="" className="giftcard-logo" />
          <span className="giftcard-amount">{money(value, locale)}</span>
          <span className="giftcard-to">{v.to || g.to}</span>
          {v.message && <span className="giftcard-msg">“{v.message}”</span>}
          <span className="giftcard-from small">{v.from ? `— ${v.from}` : ''}</span>
        </div>
        <div className="giftcard-form">
          <fieldset className="plain">
            <legend className="eyebrow">{g.amount}</legend>
            <div className="size-options">
              {amounts.map((a) => (
                <label key={a} className={`size-option${!custom && amount === a ? ' is-on' : ''}`}>
                  <input type="radio" name="gc-amount" className="sr-only" checked={!custom && amount === a} onChange={() => { setAmount(a); setCustom(''); }} />
                  <span className="size-label">{money(a, locale)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field id="gc-custom" label={g.custom} type="number" inputMode="numeric" min={50} max={5000} value={custom} onChange={(e) => setCustom(e.target.value)} />
          <div className="field-row two">
            <Field id="gc-to" label={g.to} value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} />
            <Field id="gc-contact" label={g.toEmail} value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
          </div>
          <div className="field-row two">
            <Field id="gc-from" label={g.from} value={v.from} onChange={(e) => setV({ ...v, from: e.target.value })} />
            <Field id="gc-date" label={g.date} type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="gc-msg">{g.message}</label>
            <textarea id="gc-msg" className="input" rows={3} maxLength={200} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} />
          </div>
          {/* INTEGRATION POINT: gift cards become a product in the backend; then this adds it to the bag. */}
          <p className="small muted" style={{ margin: 0 }}>{g.soon}</p>
          <NotifyForm topic="gift-cards" />
        </div>
      </div>
      <form
        className="summary-box giftcard-balance"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await giftCardBalance(code);
          setBal(r.ok && r.data !== undefined ? fmt(g.balance, { amount: money(r.data, locale) }) : g.invalid);
        }}
      >
        <h2 className="h3" style={{ margin: 0 }}>{g.balanceTitle}</h2>
        <div className="notify-row">
          <label htmlFor="gc-code" className="sr-only">{g.cardNo}</label>
          <input id="gc-code" className="input" placeholder={g.cardNo} value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn btn-secondary">{g.check}</button>
        </div>
        {config.showDrafts && <p className="small muted demo-note"><span className="draft-flag">DEMO</span> MAG-GIFT-2026</p>}
        {bal && <p role="status" style={{ margin: 0 }}>{bal}</p>}
      </form>
    </div>
  );
}

export function CorporateForm() {
  const { t } = useLocale();
  const c = t.more.corporate;
  const [sent, setSent] = useState(false);
  if (sent) return <EmptyState title={c.sent} />;
  return (
    <form
      className="summary-box corporate-form"
      onSubmit={(e) => {
        e.preventDefault();
        // INTEGRATION POINT: send to the gifting team's email / CRM.
        setSent(true);
      }}
    >
      <h2 className="h3" style={{ margin: 0 }}>{c.formTitle}</h2>
      <div className="field-row two">
        <Field id="cg-company" label={c.company} required />
        <Field id="cg-name" label={t.more.acct.name} autoComplete="name" required />
      </div>
      <div className="field-row two">
        <Field id="cg-email" label={t.more.acct.email} type="email" autoComplete="email" required />
        <Field id="cg-phone" label={t.more.acct.phone} type="tel" autoComplete="tel" required />
      </div>
      <div className="field-row two">
        <div className="field">
          <label htmlFor="cg-qty">{c.qty}</label>
          <select id="cg-qty" className="input">{c.qtyOptions.map((o) => <option key={o}>{o}</option>)}</select>
        </div>
        <Field id="cg-budget" label={c.budget} type="number" inputMode="numeric" min={50} />
      </div>
      <Field id="cg-date" label={c.date} type="date" />
      <div className="field">
        <label htmlFor="cg-details">{c.details}</label>
        <textarea id="cg-details" className="input" rows={4} />
      </div>
      <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>{c.send}</button>
    </form>
  );
}

export function Glossary() {
  const { t, locale } = useLocale();
  const gl = t.more.glossary;
  const [q, setQ] = useState('');
  const terms = useMemo(() => {
    const s = q.trim().toLowerCase();
    return glossary
      .filter((x) => !s || x.term.en.toLowerCase().includes(s) || x.term.ar.includes(s) || x.def[locale].toLowerCase().includes(s))
      .sort((a, b) => a.term[locale].localeCompare(b.term[locale], locale));
  }, [q, locale]);
  return (
    <div className="glossary">
      <label className="shop-search glossary-search">
        <IconSearch />
        <span className="sr-only">{gl.filter}</span>
        <input type="search" placeholder={gl.filter} value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <p className="sr-only" aria-live="polite">{terms.length}</p>
      {terms.length ? (
        <dl className="glossary-list">
          {terms.map((x) => (
            <div key={x.id} id={x.id} className="glossary-item">
              <dt>{x.term[locale]}<span className="small muted">{locale === 'ar' ? x.term.en : x.term.ar}</span></dt>
              <dd>{x.def[locale]}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <EmptyState title={fmt(gl.none, { q })} />
      )}
    </div>
  );
}

function notesOf(p: Product) {
  return p.notes ?? productNotes[p.slug] ?? (config.showDrafts && p.category !== 'bakhoor' ? categoryNotes[p.category as Exclude<typeof p.category, 'bakhoor'>] : null);
}

export function Compare() {
  const { t, locale, href } = useLocale();
  const c = t.more.compare;
  const router = useRouter();
  const params = useSearchParams();
  const slugs = (params.get('items') ?? '').split(',').filter(Boolean).slice(0, 3);
  const items = slugs.flatMap((s) => getProduct(s) ?? []);
  const options = getProducts().filter((p) => p.category !== 'bakhoor' && !slugs.includes(p.slug));
  const setSlugs = (next: string[]) => router.replace(href(`/compare${next.length ? `?items=${next.join(',')}` : ''}`), { scroll: false });
  const rows: { key: keyof typeof c.rows; val: (p: Product) => string }[] = [
    { key: 'price', val: (p) => money(p.price, locale) },
    { key: 'type', val: (p) => t.concentrations[p.concentration] ?? p.concentration },
    { key: 'size', val: (p) => p.size ?? c.unknown },
    { key: 'for', val: (p) => t.gender[p.gender] },
    { key: 'line', val: (p) => (p.line ? t.lines[p.line] : t.lines['misk-al-gazaal']) },
    { key: 'top', val: (p) => notesOf(p)?.top.join(', ') ?? c.unknown },
    { key: 'heart', val: (p) => notesOf(p)?.heart.join(', ') ?? c.unknown },
    { key: 'base', val: (p) => notesOf(p)?.base.join(', ') ?? c.unknown },
    { key: 'longevity', val: (p) => (p.profile ? t.ux.longevityScale[p.profile.longevity - 1] : c.unknown) },
    { key: 'projection', val: (p) => (p.profile ? t.ux.projectionScale[p.profile.projection - 1] : c.unknown) },
  ];
  return (
    <div className="compare">
      {items.length < 3 && (
        <div className="field compare-add">
          <label htmlFor="cmp-add">{c.add}</label>
          <select id="cmp-add" className="input" value="" onChange={(e) => e.target.value && setSlugs([...slugs, e.target.value])}>
            <option value="">{c.choose}</option>
            {options.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select>
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState title={c.empty} />
      ) : (
        <div className="compare-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">{c.title}</span></th>
                {items.map((p) => (
                  <th key={p.slug} scope="col">
                    <div className="compare-head">
                      <button type="button" className="icon-btn compare-remove" aria-label={`${c.remove}: ${p.name}`} onClick={() => setSlugs(slugs.filter((s) => s !== p.slug))}><IconClose /></button>
                      <span className="compare-media">{p.images[0] && <Image src={p.images[0]} alt="" fill sizes="200px" />}</span>
                      <Link href={href(`/${p.route}/${p.slug}`)} className="compare-name">{p.name}</Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <th scope="row">{c.rows[r.key]}</th>
                  {items.map((p) => <td key={p.slug}>{r.val(p)}</td>)}
                </tr>
              ))}
              <tr>
                <th scope="row"><span className="sr-only">{t.product.addToBag}</span></th>
                {items.map((p) => <td key={p.slug}>{p.inStock ? <AddToBag slug={p.slug} className="btn btn-primary btn-sm" /> : <span className="muted">{t.ux.soldOut}</span>}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function StoreBooking() {
  const { t } = useLocale();
  const s = t.more.store;
  const [sent, setSent] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const slots = ['11:00', '13:00', '16:00', '18:00', '20:00'];
  const [slot, setSlot] = useState(slots[0]);
  if (sent) return <p role="status" className="notice">{s.booked}</p>;
  return (
    <form
      className="summary-box booking"
      onSubmit={(e) => {
        e.preventDefault();
        // INTEGRATION POINT: send the request to the store's booking calendar or WhatsApp.
        setSent(true);
      }}
    >
      <h2 className="h3" style={{ margin: 0 }}>{s.bookTitle}</h2>
      <p className="small muted" style={{ margin: 0 }}>{s.bookLine}</p>
      <div className="field-row two">
        <Field id="bk-name" label={t.more.acct.name} autoComplete="name" required />
        <Field id="bk-phone" label={t.more.acct.phone} type="tel" autoComplete="tel" required />
      </div>
      <Field id="bk-date" label={s.date} type="date" min={today} required />
      <fieldset className="plain">
        <legend className="eyebrow">{s.time}</legend>
        <div className="size-options">
          {slots.map((x) => (
            <label key={x} className={`size-option${slot === x ? ' is-on' : ''}`}>
              <input type="radio" name="bk-slot" className="sr-only" checked={slot === x} onChange={() => setSlot(x)} />
              <span className="size-label" dir="ltr">{x}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="submit" className="btn btn-primary" style={{ justifySelf: 'start' }}>{s.book}</button>
    </form>
  );
}
