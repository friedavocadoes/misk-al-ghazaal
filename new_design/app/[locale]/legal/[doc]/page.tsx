import { notFound } from 'next/navigation';
import { resolveLocale, alternates } from '@/lib/page';
import { locales } from '@/lib/i18n';

const DOCS = ['terms', 'privacy', 'cookies'] as const;
type Doc = (typeof DOCS)[number];
type Props = { params: Promise<{ locale: string; doc: string }> };

export function generateStaticParams() {
  return locales.flatMap((locale) => DOCS.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: Props) {
  const { doc } = await params;
  const { t, locale } = await resolveLocale(params);
  if (!DOCS.includes(doc as Doc)) return {};
  return { title: t.footer[doc as Doc], alternates: alternates(`/legal/${doc}`, locale) };
}

/** TODO: paste the approved legal text (current site: /pages/terms). */
export default async function Legal({ params }: Props) {
  const { doc } = await params;
  const { t } = await resolveLocale(params);
  if (!DOCS.includes(doc as Doc)) notFound();
  return (
    <div className="container-text section-sm">
      <h1 className="h1">{t.footer[doc as Doc]}</h1>
      <p className="muted" style={{ marginTop: 24 }}><span className="draft-flag">{t.common.draft}</span> Legal text to be supplied.</p>
    </div>
  );
}
