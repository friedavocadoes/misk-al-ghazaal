'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Order } from '@/lib/commerce/types';
import { money } from '@/lib/format';
import { useLocale } from './providers';
import { DrawnMark } from './ui/mark';
import { waLink } from './whatsapp';
import { track } from '@/lib/analytics';

export function Confirmation() {
  const { t, locale, href } = useLocale();
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('mag-last-order');
      if (raw) {
        const o: Order = JSON.parse(raw);
        setOrder(o);
        // purchase fires once per order (the flag stops a refresh from counting it twice)
        if (!sessionStorage.getItem(`mag-tracked-${o.id}`)) {
          const items = JSON.parse(sessionStorage.getItem('mag-last-order-items') || '[]');
          track('purchase', { transaction_id: o.id, value: o.total, items });
          sessionStorage.setItem(`mag-tracked-${o.id}`, '1');
        }
      }
    } catch {}
  }, []);
  return (
    <section className="confirm">
      <div style={{ display: 'grid', gap: 20, justifyItems: 'center', maxWidth: 560 }}>
        <DrawnMark delay={0.2} />
        <h1 className="h1">{t.confirmation.title}</h1>
        <p className="lead muted">{t.confirmation.line}</p>
        {order && (
          <p>
            {t.confirmation.order} <strong>{order.id}</strong> · {money(order.total, locale)}
          </p>
        )}
        <div className="next-steps">
          <h2 className="eyebrow" style={{ margin: 0 }}>{t.ux.nextTitle}</h2>
          <ol>
            {t.ux.nextSteps.map((s, i) => (
              <li key={s.t}>
                <span className="step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <strong>{s.t}</strong>
                  <p className="small muted">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <a className="btn btn-primary" href={waLink(order ? `Order ${order.id}` : undefined)} target="_blank" rel="noopener noreferrer">{t.confirmation.track}</a>
          <Link className="btn btn-secondary" href={href('/')}>{t.confirmation.continue}</Link>
        </div>
      </div>
    </section>
  );
}
