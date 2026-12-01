'use client';
import { useEffect, useState } from 'react';
import { useRecent } from '@/lib/cart';
import { getProduct } from '@/lib/commerce';
import { useLocale } from '../providers';
import { ProductCard } from '../product-card';

export function RecentlyViewed({ exclude }: { exclude: string }) {
  const { t } = useLocale();
  const slugs = useRecent((s) => s.slugs);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const items = slugs.filter((s) => s !== exclude).map(getProduct).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 4);
  if (!mounted || !items.length) return null;
  return (
    <section className="section-sm container">
      <h2 className="h2" style={{ marginBottom: 32 }}>{t.product.recent}</h2>
      <div className="grid-products">{items.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
    </section>
  );
}
