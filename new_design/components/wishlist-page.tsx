'use client';
import { useEffect, useState } from 'react';
import { useWishlist } from '@/lib/cart';
import { getProduct } from '@/lib/commerce';
import { useLocale } from './providers';
import { ProductCard } from './product-card';
import { EmptyState } from './ui/empty-state';
import Link from 'next/link';

export function WishlistPage() {
  const { t, href } = useLocale();
  const slugs = useWishlist((s) => s.slugs);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const items = slugs.map(getProduct).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <div className="container section-sm">
      <h1 className="h1" style={{ marginBottom: 32 }}>{t.pages.wishlistTitle}</h1>
      {mounted && (items.length ? (
        <div className="grid-products">{items.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
      ) : (
        <EmptyState title={t.ux.emptyWishTitle} line={t.pages.wishlistEmpty}>
          <Link href={href('/shop?sort=best-selling')} className="btn btn-primary">{t.nav.shopAll}</Link>
        </EmptyState>
      ))}
    </div>
  );
}
