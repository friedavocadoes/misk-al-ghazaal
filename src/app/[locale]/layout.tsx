import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";
import { brandSans,brandSerif,arabicSans,arabicSerif } from "@/features/design/fonts";

import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "leaflet/dist/leaflet.css";
import "../globals.css";
import { InitialLoader } from "@/features/design/components/motion/loader";
import { INITIAL_LOADING_BOOT, INITIAL_LOADING_CSS } from "@/lib/initial-loading";



export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl() || "http://localhost:3000"),
  title: "Misk Al Gazaal — Perfumes, Dukhoon & Bakhoor",
  description:
    "Authentic Misk Al Gazaal perfumes, dukhoon and bakhoor — direct from manufacturer, delivered across the UAE.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout(
  props: LayoutProps<"/[locale]">
) {
  const { locale } = await props.params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  let messages: Record<string, unknown>;
  try {
    messages = (await import(`@/messages/${locale}.json`)).default;
  } catch {
    messages = (await import("@/messages/en.json")).default;
  }

  return (
    <html
      suppressHydrationWarning
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${brandSans.variable} ${brandSerif.variable} ${arabicSans.variable} ${arabicSerif.variable} h-full storefront-design`}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: INITIAL_LOADING_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: INITIAL_LOADING_BOOT }} />
        <noscript><style>{"#initial-loading-screen{display:none}"}</style></noscript>
      </head>
      <body className="min-h-full storefront-design">
        <InitialLoader ar={locale === "ar"} />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {props.children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
