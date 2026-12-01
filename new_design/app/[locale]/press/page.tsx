import { resolveLocale, alternates } from '@/lib/page';
import { EmptyState } from '@/components/ui/empty-state';
import { config } from '@/lib/config';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.press.title, alternates: alternates('/press', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{t.more.press.title}</h1>
        <p className="lead muted">{t.more.press.lead}</p>
      </header>
      {/* TODO (owner): add articles and awards here as cards when you have them. */}
      <EmptyState title={t.more.press.empty} line={t.more.press.contactLine}>
        <a className="btn btn-primary" href={`mailto:${config.supportEmail}?subject=Press`}>{t.more.press.contact}</a>
      </EmptyState>
    </div>
  );
}
