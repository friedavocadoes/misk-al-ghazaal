import { resolveLocale, alternates } from '@/lib/page';
import { Suspense } from 'react';
import { Compare } from '@/components/more-pages';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.compare.title, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{t.more.compare.title}</h1>
        <p className="lead muted">{t.more.compare.lead}</p>
      </header>
      <Suspense><Compare /></Suspense>
    </div>
  );
}
