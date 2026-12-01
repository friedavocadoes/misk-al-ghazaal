import { resolveLocale } from '@/lib/page';
import { EmptyState } from '@/components/ui/empty-state';
import { config } from '@/lib/config';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t } = await resolveLocale(params);
  return { title: t.more.maintenance.title, robots: { index: false, follow: false } };
}

/** Shown for every page while MAINTENANCE=1 is set (see middleware.ts). */
export default async function Maintenance({ params }: Props) {
  const { t } = await resolveLocale(params);
  return (
    <div className="container section">
      <EmptyState heading="h1" title={t.more.maintenance.title} line={t.more.maintenance.line}>
        <a className="btn btn-primary" href={`https://wa.me/${config.whatsappNumber}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </EmptyState>
    </div>
  );
}
