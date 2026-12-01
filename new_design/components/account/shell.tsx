'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAccount, myOrders, type AccountOrder, type Address } from '@/lib/account';
import { useWishlist, useCart } from '@/lib/cart';
import { getProduct } from '@/lib/commerce';
import { money } from '@/lib/format';
import { config } from '@/lib/config';
import { useLocale, fmt } from '../providers';
import { EmptyState } from '../ui/empty-state';
import { StatusChip, StatusTimeline, OrderLines, dateLabel } from './orders';
import { Field } from './auth';

const NAV = [
  ['overview', ''],
  ['orders', '/orders'],
  ['addresses', '/addresses'],
  ['wishlist', '/wishlist'],
  ['settings', '/settings'],
] as const;

/** Signed-in frame: side navigation on desktop, scrollable tabs on phones. Signed-out visitors go to sign in. */
export function AccountShell({ title, children }: { title: string; children: ReactNode }) {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const router = useRouter();
  const pathname = usePathname();
  const { user, setUser } = useAccount();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (ready && !user) router.replace(href('/account/sign-in'));
  }, [ready, user, router, href]);
  // On phones the menu is a sideways-scrolling row: bring the current page's link into view (the nav only, not the page).
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.account-nav nav');
    const on = nav?.querySelector<HTMLElement>('.is-on');
    if (!nav || !on || nav.scrollWidth <= nav.clientWidth) return;
    const n = nav.getBoundingClientRect(), o = on.getBoundingClientRect();
    nav.scrollBy({ left: o.left - n.left - (n.width - o.width) / 2 });
  }, [ready, user, pathname]);
  if (!ready || !user) return <div className="container section"><h1 className="sr-only">{title}</h1></div>;
  return (
    <div className="container section-sm account">
      <aside className="account-nav" aria-label={a.account}>
        <p className="eyebrow" style={{ margin: 0 }}>{a.account}</p>
        <nav>
          {NAV.map(([k, p]) => {
            const to = k === 'wishlist' ? href('/wishlist') : href(`/account${p}`);
            const on = pathname === to || (p && pathname.startsWith(to));
            return <Link key={k} href={to} className={`account-link${on ? ' is-on' : ''}`} aria-current={on ? 'page' : undefined}>{a.nav[k]}</Link>;
          })}
          <button type="button" className="account-link" onClick={() => { setUser(null); router.push(href('/')); }}>{a.signOut}</button>
        </nav>
      </aside>
      <div className="account-main">
        <h1 className="h2">{title}</h1>
        {config.showDrafts && <p className="small muted demo-note"><span className="draft-flag">DEMO</span> {a.demoNote}</p>}
        {children}
      </div>
    </div>
  );
}

function useOrders() {
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  useEffect(() => {
    myOrders().then(setOrders);
  }, []);
  return orders;
}

function OrderCard({ o }: { o: AccountOrder }) {
  const { t, locale, href } = useLocale();
  const a = t.more.acct;
  const count = o.lines.reduce((s, l) => s + l.qty, 0);
  return (
    <article className="order-card">
      <div className="order-card-head">
        <div>
          <p className="eyebrow" style={{ margin: 0 }}>{a.order} {o.id}</p>
          <p className="small muted" style={{ margin: 0 }}>{a.placed} {dateLabel(o.createdAt, locale)} · {fmt(a.items, { n: count })} · {money(o.total, locale)}</p>
        </div>
        <StatusChip status={o.status} />
      </div>
      <div className="order-thumbs">
        {o.lines.map((l) => {
          const p = getProduct(l.slug);
          return <span key={l.slug} className="order-thumb">{p?.images[0] && <Image src={p.images[0]} alt={p.name} width={64} height={80} />}</span>;
        })}
      </div>
      <div className="order-card-actions">
        <Link href={href(`/account/orders/${o.id}`)} className="btn btn-primary btn-sm">{a.viewOrder}</Link>
        {o.status !== 'delivered' && o.status !== 'cancelled' && <Link href={href(`/track?order=${o.id}`)} className="btn btn-secondary btn-sm">{a.track}</Link>}
        {o.status === 'delivered' && <Link href={href(`/returns?order=${o.id}`)} className="link small">{a.startReturn}</Link>}
      </div>
    </article>
  );
}

export function Overview() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const user = useAccount((s) => s.user);
  const orders = useOrders();
  const wish = useWishlist((s) => s.slugs.length);
  const addresses = useAccount((s) => s.addresses.length);
  return (
    <AccountShell title={fmt(a.hello, { name: user?.name ?? '' })}>
      <p className="muted" style={{ marginTop: 0 }}>{a.overviewLine}</p>
      <section className="account-block">
        <div className="section-head"><h2 className="h3">{a.recentOrder}</h2>{orders && orders.length > 0 && <Link href={href('/account/orders')} className="link small">{a.viewAll}</Link>}</div>
        {orders === null ? <div className="skeleton" style={{ height: 160 }} /> : orders.length ? <OrderCard o={orders[0]} /> : (
          <EmptyState title={a.noOrders} line={a.noOrdersLine}><Link href={href('/shop')} className="btn btn-primary">{t.nav.shopAll}</Link></EmptyState>
        )}
      </section>
      <div className="account-tiles">
        <Link href={href('/account/orders')} className="account-tile"><strong>{a.nav.orders}</strong><span className="muted small">{orders?.length ?? 0}</span></Link>
        <Link href={href('/account/addresses')} className="account-tile"><strong>{a.nav.addresses}</strong><span className="muted small">{addresses}</span></Link>
        <Link href={href('/wishlist')} className="account-tile"><strong>{a.nav.wishlist}</strong><span className="muted small">{wish}</span></Link>
        <Link href={href('/account/settings')} className="account-tile"><strong>{a.nav.settings}</strong><span className="muted small">{user?.email || user?.phone}</span></Link>
      </div>
    </AccountShell>
  );
}

export function Orders() {
  const { t, href } = useLocale();
  const a = t.more.acct;
  const orders = useOrders();
  return (
    <AccountShell title={a.nav.orders}>
      {orders === null ? <div className="skeleton" style={{ height: 200 }} /> : orders.length ? (
        <div className="order-list">{orders.map((o) => <OrderCard key={o.id} o={o} />)}</div>
      ) : (
        <EmptyState title={a.noOrders} line={a.noOrdersLine}><Link href={href('/shop')} className="btn btn-primary">{t.nav.shopAll}</Link></EmptyState>
      )}
    </AccountShell>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const { t, locale, href } = useLocale();
  const a = t.more.acct;
  const orders = useOrders();
  const add = useCart((s) => s.add);
  const o = orders?.find((x) => x.id === id);
  return (
    <AccountShell title={`${a.order} ${id}`}>
      {orders === null ? <div className="skeleton" style={{ height: 240 }} /> : !o ? (
        <EmptyState title={t.more.track.notFound} line={t.more.track.notFoundLine}><Link href={href('/account/orders')} className="btn btn-primary">{a.nav.orders}</Link></EmptyState>
      ) : (
        <div className="order-detail">
          <div className="order-detail-main">
            <div className="row" style={{ alignItems: 'center' }}><span className="small muted">{a.placed} {dateLabel(o.createdAt, locale)}</span><StatusChip status={o.status} /></div>
            <StatusTimeline order={o} />
            <OrderLines order={o} />
          </div>
          <aside className="summary-box order-detail-side">
            <h2 className="h3" style={{ margin: 0 }}>{a.summary}</h2>
            <div><p className="eyebrow" style={{ margin: 0 }}>{a.deliverTo}</p><p style={{ margin: 0 }}>{o.address}</p></div>
            <div><p className="eyebrow" style={{ margin: 0 }}>{a.payment}</p><p style={{ margin: 0 }}>{o.payment}</p></div>
            <div className="row" style={{ fontWeight: 500, fontSize: 20 }}><span>{a.total}</span><span>{money(o.total, locale)}</span></div>
            <button type="button" className="btn btn-primary btn-block" onClick={() => o.lines.forEach((l) => add(l.slug, l.qty))}>{a.reorder}</button>
            {o.status === 'delivered' ? <Link href={href(`/returns?order=${o.id}`)} className="btn btn-secondary btn-block">{a.startReturn}</Link> : <Link href={href(`/track?order=${o.id}`)} className="btn btn-secondary btn-block">{a.track}</Link>}
          </aside>
        </div>
      )}
    </AccountShell>
  );
}

const EMPTY: Address = { id: '', label: '', name: '', phone: '', emirate: '', area: '', street: '', isDefault: false };

export function Addresses() {
  const { t } = useLocale();
  const a = t.more.acct;
  const { addresses, saveAddress, removeAddress, setDefault } = useAccount();
  const [editing, setEditing] = useState<Address | null>(null);
  const [err, setErr] = useState<Record<string, string | null>>({});
  return (
    <AccountShell title={a.addressesTitle}>
      {editing ? (
        <form
          className="summary-box address-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const req = (v: string) => (v.trim() ? null : a.errors.required);
            const next = { name: req(editing.name), emirate: req(editing.emirate), area: req(editing.area), street: req(editing.street) };
            setErr(next);
            if (Object.values(next).some(Boolean)) return;
            saveAddress({ ...editing, id: editing.id || `adr-${Date.now()}` });
            setEditing(null);
          }}
        >
          <h2 className="h3" style={{ margin: 0 }}>{editing.id ? a.editAddress : a.addAddress}</h2>
          <Field id="ad-label" label={a.label} value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />
          <div className="field-row two">
            <Field id="ad-name" label={a.name} autoComplete="name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} error={err.name} />
            <Field id="ad-phone" label={a.phone} type="tel" autoComplete="tel" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
          </div>
          <div className="field-row two">
            <div className={`field${err.emirate ? ' is-invalid' : ''}`}>
              <label htmlFor="ad-emirate">{t.checkout.emirate}</label>
              <select id="ad-emirate" className="input" autoComplete="address-level1" value={editing.emirate} onChange={(e) => setEditing({ ...editing, emirate: e.target.value })} aria-invalid={!!err.emirate}>
                <option value="">—</option>
                {t.checkout.emirates.map((em) => <option key={em}>{em}</option>)}
              </select>
              {err.emirate && <span className="field-error" role="alert">{err.emirate}</span>}
            </div>
            <Field id="ad-area" label={t.checkout.area} autoComplete="address-level2" value={editing.area} onChange={(e) => setEditing({ ...editing, area: e.target.value })} error={err.area} />
          </div>
          <Field id="ad-street" label={t.checkout.street} autoComplete="street-address" value={editing.street} onChange={(e) => setEditing({ ...editing, street: e.target.value })} error={err.street} />
          <label className="check-row"><input type="checkbox" className="check" checked={editing.isDefault} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} /><span>{a.makeDefault}</span></label>
          <div className="row-actions">
            <button type="submit" className="btn btn-primary">{a.save}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>{a.cancel}</button>
          </div>
        </form>
      ) : addresses.length ? (
        <>
          <div className="address-grid">
            {addresses.map((ad) => (
              <article key={ad.id} className="address-card">
                <div className="row" style={{ alignItems: 'center' }}>
                  <strong>{ad.label || ad.name}</strong>
                  {ad.isDefault && <span className="status-chip is-delivered">{a.default}</span>}
                </div>
                <p className="small muted" style={{ margin: 0 }}>{ad.name}{ad.phone ? ` · ${ad.phone}` : ''}<br />{ad.street}, {ad.area}, {ad.emirate}</p>
                <div className="row-actions">
                  <button type="button" className="link small" onClick={() => setEditing(ad)}>{a.editAddress}</button>
                  {!ad.isDefault && <button type="button" className="link small" onClick={() => setDefault(ad.id)}>{a.makeDefault}</button>}
                  <button type="button" className="link small" onClick={() => removeAddress(ad.id)}>{a.remove}</button>
                </div>
              </article>
            ))}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>{a.addAddress}</button>
        </>
      ) : (
        <EmptyState title={a.noAddresses} line={a.noAddressesLine}><button type="button" className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>{a.addAddress}</button></EmptyState>
      )}
    </AccountShell>
  );
}

export function Settings() {
  const { t, locale } = useLocale();
  const a = t.more.acct;
  const { user, setUser, prefs, setPrefs } = useAccount();
  const [v, setV] = useState(user);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pathname = usePathname();
  useEffect(() => setV(user), [user]);
  if (!v) return <AccountShell title={a.settingsTitle}>{null}</AccountShell>;
  const otherLangPath = locale === 'ar' ? pathname.replace(/^\/ar/, '') || '/' : `/ar${pathname}`;
  return (
    <AccountShell title={a.settingsTitle}>
      <form
        className="summary-box settings-block"
        onSubmit={(e) => {
          e.preventDefault();
          setUser(v);
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
        }}
      >
        <h2 className="h3" style={{ margin: 0 }}>{a.profile}</h2>
        <div className="field-row two">
          <Field id="st-name" label={a.name} autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          <Field id="st-phone" label={a.phone} type="tel" autoComplete="tel" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        </div>
        <Field id="st-email" label={a.email} type="email" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        <div className="row-actions"><button type="submit" className="btn btn-primary">{a.save}</button>{saved && <span role="status" className="small" style={{ color: 'var(--color-primary)' }}>{a.saved}</span>}</div>
      </form>
      <div className="summary-box settings-block">
        <h2 className="h3" style={{ margin: 0 }}>{a.language}</h2>
        <div className="row-actions">
          <span className="chip" aria-current="true" style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}>{locale === 'ar' ? 'العربية' : 'English'}</span>
          <Link href={otherLangPath} className="chip">{locale === 'ar' ? 'English' : 'العربية'}</Link>
        </div>
      </div>
      <div className="summary-box settings-block">
        <h2 className="h3" style={{ margin: 0 }}>{a.comms}</h2>
        {(Object.keys(prefs) as (keyof typeof prefs)[]).map((k) => (
          <label key={k} className="toggle-row">
            <span><strong>{t.more.prefs.topics[k]}</strong><span className="small muted">{t.more.prefs.topicsLine[k]}</span></span>
            <input type="checkbox" role="switch" className="switch" checked={prefs[k]} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} />
          </label>
        ))}
      </div>
      <div className="summary-box settings-block">
        <h2 className="h3" style={{ margin: 0 }}>{a.deleteAccount}</h2>
        <p className="small muted" style={{ margin: 0 }}>{a.deleteLine}</p>
        {confirmDelete ? (
          <div className="row-actions">
            {/* INTEGRATION POINT: delete the customer account in the backend. */}
            <button type="button" className="btn btn-primary" onClick={() => setUser(null)}>{a.deleteAccount}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setConfirmDelete(false)}>{a.cancel}</button>
          </div>
        ) : (
          <button type="button" className="link small" style={{ justifySelf: 'start' }} onClick={() => setConfirmDelete(true)}>{a.deleteAccount}</button>
        )}
      </div>
    </AccountShell>
  );
}
