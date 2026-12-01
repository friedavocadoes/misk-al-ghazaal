'use client';
import Image from 'next/image';
import type { AccountOrder } from '@/lib/account';
import type { OrderStatus } from '@/data/demo-account';
import { getProduct } from '@/lib/commerce';
import { money } from '@/lib/format';
import { useLocale } from '../providers';
import { IconCheck } from '../ui/icons';

const FLOW: OrderStatus[] = ['placed', 'confirmed', 'prepared', 'out', 'delivered'];

export function dateLabel(iso: string, locale: string, withTime = false) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}), timeZone: 'Asia/Dubai', numberingSystem: 'latn',
  }).format(new Date(iso));
}

/** Vertical status timeline: done steps filled, current step marked, future steps quiet. */
export function StatusTimeline({ order }: { order: AccountOrder }) {
  const { t, locale } = useLocale();
  const s = t.more.acct.statuses;
  const reached = FLOW.indexOf(order.status);
  return (
    <ol className="timeline" aria-label={t.more.acct.status}>
      {FLOW.map((st, i) => {
        const at = order.history.find((h) => h.status === st)?.at;
        const state = i < reached ? 'done' : i === reached ? 'current' : 'todo';
        return (
          <li key={st} className={`timeline-step is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="timeline-dot" aria-hidden="true">{state !== 'todo' && <IconCheck />}</span>
            <span className="timeline-text">
              <strong>{s[st]}</strong>
              {at && <span className="small muted">{dateLabel(at, locale, true)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StatusChip({ status }: { status: OrderStatus }) {
  const { t } = useLocale();
  return <span className={`status-chip is-${status}`}>{t.more.acct.statuses[status]}</span>;
}

export function OrderLines({ order }: { order: AccountOrder }) {
  const { locale } = useLocale();
  return (
    <ul className="order-lines">
      {order.lines.map((l) => {
        const p = getProduct(l.slug);
        return (
          <li key={l.slug}>
            <span className="order-thumb">{p?.images[0] && <Image src={p.images[0]} alt="" width={64} height={80} />}</span>
            <span className="order-line-name">
              {p?.name ?? l.slug}
              <span className="small muted">× {l.qty}</span>
            </span>
            <span>{money(l.price * l.qty, locale)}</span>
          </li>
        );
      })}
    </ul>
  );
}
