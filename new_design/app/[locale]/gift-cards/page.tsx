import { resolveLocale, alternates } from '@/lib/page';
import { GiftCards } from '@/components/more-pages';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.giftcards.title, alternates: alternates('/gift-cards', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{t.more.giftcards.title}</h1>
        <p className="lead muted">{t.more.giftcards.lead}</p>
      </header>
      <GiftCards />
    </div>
  );
}
