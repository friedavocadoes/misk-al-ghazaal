import { resolveLocale, alternates } from '@/lib/page';
import { Addresses } from '@/components/account/shell';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.acct.addressesTitle, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <Addresses />
  );
}
