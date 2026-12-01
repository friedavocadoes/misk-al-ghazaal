import { resolveLocale, alternates } from '@/lib/page';
import { DiscoverySet } from '@/components/more-pages';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.discovery.title, alternates: alternates('/discovery-set', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <p className="eyebrow">{t.more.footer.discovery}</p>
        <h1 className="h1">{t.more.discovery.title}</h1>
        <p className="lead muted">{t.more.discovery.lead}</p>
      </header>
      <DiscoverySet />
    </div>
  );
}
