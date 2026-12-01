import { resolveLocale } from '@/lib/page';
import { Confirmation } from '@/components/confirmation';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { t } = await resolveLocale(params);
  return { title: t.confirmation.order, robots: { index: false, follow: false } };
}

export default function ConfirmationPage() {
  return <Confirmation />;
}
