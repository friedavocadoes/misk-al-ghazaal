import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import '../globals.css';
import { brandSans, brandSerif, arabicSans, arabicSerif } from '../fonts';
import { getDict, isLocale, dir, locales } from '@/lib/i18n';
import { config } from '@/lib/config';
import { LocaleProvider } from '@/components/providers';
import { Header } from '@/components/header';
import { BagDrawer } from '@/components/bag-drawer';
import { Footer } from '@/components/footer';
import { WhatsAppFab } from '@/components/whatsapp';
import { CookieBar } from '@/components/cookie-bar';
import { SmoothScroll } from '@/components/motion/smooth-scroll';
import { Loader } from '@/components/motion/loader';
import { Analytics } from '@/components/analytics';
import { Cascade } from '@/components/motion/cascade';
import { getActiveCampaign } from '@/lib/campaigns';

/** Pages refresh hourly so seasonal campaigns start and end on their dates. */
export const revalidate = 3600;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === 'ar';
  return {
    metadataBase: new URL(config.siteUrl),
    title: { default: ar ? 'مسك الغزال | عطور عربية من الإمارات' : 'Misk Al Gazaal | Arabian Perfumes from the UAE', template: ar ? '%s | مسك الغزال' : '%s | Misk Al Gazaal' },
    description: ar
      ? 'عطور وعود وبخور ودخون نصنعها في مصنعنا في عجمان، بخبرة تسعة وعشرين عامًا. توصيل سريع داخل الإمارات.'
      : 'Perfume, oud, bakhoor and dukhoon, made in our own factory in Ajman with 29 years of craft. Fast delivery across the UAE.',
    openGraph: { siteName: 'Misk Al Gazaal', locale: ar ? 'ar_AE' : 'en_AE', type: 'website' },
    twitter: { card: 'summary_large_image' },
  };
}

export const viewport: Viewport = { themeColor: '#095E66', width: 'device-width', initialScale: 1 };

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const base = getDict(locale);
  const campaign = getActiveCampaign();
  // A running campaign's message leads the announcement bar; free delivery moves to second place.
  const t = campaign?.announcement
    ? {
        ...base,
        announcement: campaign.announcement[locale],
        announcements: [base.announcement.replace('{amount}', String(config.freeShippingThreshold)), ...base.announcements],
      }
    : base;
  return (
    <html lang={locale} dir={dir(locale)} data-drafts={config.showDrafts ? '' : undefined} className={`${brandSans.variable} ${brandSerif.variable} ${arabicSans.variable} ${arabicSerif.variable}`}>
      <body>
        <a href="#main" className="skip">{t.common.skip}</a>
        <LocaleProvider locale={locale} t={t}>
          <Loader />
          <SmoothScroll />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <BagDrawer />
          <WhatsAppFab />
          <CookieBar />
          <Analytics />
          <Cascade />
        </LocaleProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'Misk Al Gazaal',
              url: config.siteUrl,
              logo: `${config.siteUrl}/logos/badge-teal.svg`,
            }),
          }}
        />
      </body>
    </html>
  );
}
