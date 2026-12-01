import { resolveLocale, alternates } from '@/lib/page';
import { Suspense } from 'react';
import { ReturnFlow } from '@/components/order-help';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.returns.title, robots: { index: false, follow: true } };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm"><Suspense><ReturnFlow /></Suspense></div>
  );
}
