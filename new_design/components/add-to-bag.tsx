'use client';
import { useState } from 'react';
import { useCart } from '@/lib/cart';
import { useLocale } from './providers';
import { IconCheck } from './ui/icons';

export function AddToBag({
  slug, qty = 1, label, className = 'btn btn-primary btn-block', imageSelector, extraSlugs = [],
}: { slug: string; qty?: number; label?: string; className?: string; imageSelector?: string; extraSlugs?: string[] }) {
  const { t } = useLocale();
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={className}
      data-added={done || undefined}
      onClick={() => {
        add(slug, qty);
        extraSlugs.forEach((s) => add(s, 1));
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? (
        <>
          <IconCheck /> {t.product.added}
        </>
      ) : (
        label ?? t.product.addToBag
      )}
    </button>
  );
}
