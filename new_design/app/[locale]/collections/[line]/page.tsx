import { notFound } from 'next/navigation';
import { getByLine } from '@/lib/commerce';
import { resolveLocale, alternates } from '@/lib/page';
import { locales } from '@/lib/i18n';
import { Listing } from '@/components/listing';
import { SplitHeading } from '@/components/motion/split-heading';

const LINES = ['noorjes', 'originales', 'gazaal', 'misk-al-gazaal'] as const;
type Line = (typeof LINES)[number];
type Props = { params: Promise<{ locale: string; line: string }> };

export function generateStaticParams() {
  return locales.flatMap((locale) => LINES.map((line) => ({ locale, line })));
}

export async function generateMetadata({ params }: Props) {
  const { line } = await params;
  const { t, locale } = await resolveLocale(params);
  if (!LINES.includes(line as Line)) return {};
  return { title: t.lines[line as Line], alternates: alternates(`/collections/${line}`, locale) };
}

export default async function LinePage({ params }: Props) {
  const { line } = await params;
  const { t } = await resolveLocale(params);
  if (!LINES.includes(line as Line)) notFound();
  return (
    <>
      <header className="container page-head">
        <p className="eyebrow">{t.home.linesTitle}</p>
        <SplitHeading as="h1" className="h1" onScroll={false}>{t.lines[line as Line]}</SplitHeading>
        <p className="lead muted" style={{ marginTop: 16 }}>{t.home.linesCopy[line as Line]}</p>
      </header>
      <Listing products={getByLine(line)} init={{}} />
    </>
  );
}
