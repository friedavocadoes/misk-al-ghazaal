'use client';
import Link from 'next/link';
import { getBestSellers } from '@/lib/commerce';
import { useLocale } from '@/components/providers';
import { ProductCard } from '@/components/product-card';
import { Logo } from '@/components/ui/logo';

export default function NotFound() {
  const { t, href } = useLocale();
  return (
    <div className="container section-sm">
      <title>{t.pages.notFoundTitle}</title>
      <div className="center" style={{ display: 'grid', justifyItems: 'center', gap: 20, paddingBlock: 40 }}>
        <Logo variant="mark" alt="" className="hero-logo" />
        <h1 className="h1">{t.pages.notFoundTitle}</h1>
        <p className="lead muted">{t.pages.notFoundLine}</p>
        <form action={href('/shop')} className="shop-search notfound-search" role="search">
          <span className="sr-only">{t.ux.searchHouse}</span>
          <input type="search" name="q" placeholder={t.ux.searchHouse} aria-label={t.ux.searchHouse} />
        </form>
        <p className="small muted" style={{ margin: 0 }}>{t.ux.browse}</p>
        <div className="notfound-chips">
          {(['perfumes', 'oud', 'bakhoor'] as const).map((k) => (
            <Link key={k} href={href(`/shop/${k}`)} className="chip">{t.nav[k]}</Link>
          ))}
          <Link href={href('/scent-finder')} className="chip">{t.finder.nav}</Link>
        </div>
      </div>
      <h2 className="h2" style={{ margin: '48px 0 32px' }}>{t.home.bestTitle}</h2>
      <div className="grid-products">{getBestSellers(4).map((p) => <ProductCard key={p.slug} product={p} />)}</div>
    </div>
  );
}
