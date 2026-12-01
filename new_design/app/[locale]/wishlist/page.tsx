import { resolveLocale } from '@/lib/page';
import { WishlistPage } from '@/components/wishlist-page';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { t } = await resolveLocale(params);
  return { title: t.nav.wishlist, robots: { index: false } };
}

export default function Page() {
  return <WishlistPage />;
}
