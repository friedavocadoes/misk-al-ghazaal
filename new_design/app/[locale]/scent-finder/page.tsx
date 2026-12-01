import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { ScentFinder } from '@/components/scent-finder';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.finder.title, description: t.finder.lead, alternates: alternates('/scent-finder', locale) };
}

export default function ScentFinderPage() {
  return (
    <section className="section-sm container">
      <ScentFinder />
    </section>
  );
}
