import { resolveLocale, alternates } from '@/lib/page';
import { OrderDetail } from '@/components/account/shell';
type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.acct.order, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  const { id } = await params;
  return (
    <OrderDetail id={id} />
  );
}
