import { notFound } from 'next/navigation';
import { articles } from '@/data/content';
import { getProduct } from '@/lib/commerce';
import { locales } from '@/lib/i18n';
import { resolveLocale, alternates } from '@/lib/page';
import { ProductCard } from '@/components/product-card';

type Props = { params: Promise<{ locale: string; slug: string }> };

export function generateStaticParams() {
  return locales.flatMap((locale) => articles.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const { locale } = await resolveLocale(params);
  const a = articles.find((x) => x.slug === slug);
  if (!a) return {};
  return { title: a.title[locale], description: a.excerpt[locale], alternates: alternates(`/journal/${slug}`, locale) };
}

/** 7hink: table-of-contents-for-article (headings list) + related products. */
export default async function Article({ params }: Props) {
  const { slug } = await params;
  const { t, locale } = await resolveLocale(params);
  const a = articles.find((x) => x.slug === slug);
  if (!a) notFound();
  const body = a.body[locale];
  const toc = body.filter((b) => b.h);
  const related = a.related.map(getProduct).filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <article className="section-sm">
      <div className="container-text">
        <p className="eyebrow">{t.pages.journalTitle} <span className="draft-flag">{t.common.draft}</span></p>
        <h1 className="h1">{a.title[locale]}</h1>
        <p className="lead muted" style={{ marginTop: 16 }}>{a.excerpt[locale]}</p>
        {toc.length > 0 && (
          <nav aria-label="Contents" style={{ margin: '32px 0', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {toc.map((b, i) => <a key={i} className="chip" href={`#s${i}`}>{b.h}</a>)}
          </nav>
        )}
        <div className="prose">
          {body.map((b, i) => (
            <div key={i}>
              {b.h && <h2 id={`s${toc.indexOf(b)}`}>{b.h}</h2>}
              <p>{b.p}</p>
            </div>
          ))}
        </div>
      </div>
      {related.length > 0 && (
        <div className="container section-sm">
          <h2 className="h2" style={{ marginBottom: 32 }}>{t.product.related}</h2>
          <div className="grid-products">{related.map((p) => <ProductCard key={p.slug} product={p} />)}</div>
        </div>
      )}
    </article>
  );
}
