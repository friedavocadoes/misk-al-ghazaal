import Link from 'next/link';
import { articles } from '@/data/content';
import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { Reveal } from '@/components/motion/reveal';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.pages.journalTitle, description: t.pages.journalLead, alternates: alternates('/journal', locale) };
}

export default async function Journal({ params }: LocaleParams) {
  const { t, locale, href } = await resolveLocale(params);
  return (
    <div className="container section-sm">
      <h1 className="h1">{t.pages.journalTitle}</h1>
      <p className="lead muted" style={{ margin: '16px 0 48px' }}>{t.pages.journalLead}</p>
      <Reveal className="cards-3">
        {articles.map((a) => (
          <Link key={a.slug} href={href(`/journal/${a.slug}`)} className="article-card" data-reveal>
            <h2 className="h3" style={{ fontSize: 26, color: 'var(--color-primary)' }}>{a.title[locale]}</h2>
            <p className="serif muted" style={{ margin: 0 }}>{a.excerpt[locale]}</p>
            <span className="link">{t.pages.readMore} <span className="dir-arrow" aria-hidden="true">→</span></span>
          </Link>
        ))}
      </Reveal>
    </div>
  );
}
