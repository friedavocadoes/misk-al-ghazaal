import en from "@/features/design/messages/en";
import ar from "@/features/design/messages/ar";

export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export type Dict = typeof en;

export function isLocale(v: string): v is Locale {
  return (locales as readonly string[]).includes(v);
}
export function getDict(locale: Locale): Dict {
  return locale === "ar" ? ar : en;
}
/** Build a link for the current locale: English at the root, Arabic under /ar. */
export function lh(locale: Locale, path: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  const p = path.startsWith("/") ? path : `/${path}`;
  if (locale === "ar") return p === "/" ? "/ar" : `/ar${p}`;
  return p;
}
export const dir = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");
