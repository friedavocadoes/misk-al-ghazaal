import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";
import { brandSans,brandSerif,arabicSans,arabicSerif } from "@/features/design/fonts";

import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "leaflet/dist/leaflet.css";
import "../globals.css";
import "@/features/design/design.css";
import "@/features/design/integration.css";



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
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={`${brandSans.variable} ${brandSerif.variable} ${arabicSans.variable} ${arabicSerif.variable} h-full storefront-design`}
    >
      <body className="min-h-full storefront-design">
        <NextIntlClientProvider locale={locale} messages={messages}>
          {props.children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
