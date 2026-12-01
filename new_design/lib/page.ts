import { notFound } from 'next/navigation';
import { getDict, isLocale, lh, type Locale } from './i18n';

export type LocaleParams = { params: Promise<{ locale: string }> };

export async function resolveLocale(params: Promise<{ locale: string }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as Locale;
  return { locale: l, t: getDict(l), href: (p: string) => lh(l, p) };
}

/** hreflang alternates for a path that exists in both languages. */
export function alternates(path: string, locale: Locale) {
  return {
    canonical: lh(locale, path),
    languages: { en: lh('en', path), ar: lh('ar', path), 'x-default': lh('en', path) },
  };
}
