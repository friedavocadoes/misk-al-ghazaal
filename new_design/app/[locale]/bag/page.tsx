import { resolveLocale } from '@/lib/page';
import { BagPage } from '@/components/bag-page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { t } = await resolveLocale(params);
  return { title: t.bag.title, robots: { index: false } };
}

export default function Bag() {
  return <BagPage />;
}
