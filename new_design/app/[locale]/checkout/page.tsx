import { resolveLocale } from '@/lib/page';
import { Checkout } from '@/components/checkout';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { t } = await resolveLocale(params);
  return { title: t.checkout.title, robots: { index: false } };
}

export default function CheckoutPage() {
  return <Checkout />;
}
