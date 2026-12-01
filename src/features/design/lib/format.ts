import type { Locale } from "./i18n";

export function money(amount: number, locale: Locale): string {
  const n = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    amount,
  );
  return locale === "ar" ? `${n} د.إ` : `AED ${n}`;
}
export function savingPercent(
  price: number,
  original?: number | null,
): number | null {
  if (!original || original <= price) return null;
  return Math.round(((original - price) / original) * 100);
}

/** Replace {placeholders} in a message. Server- and client-safe. */
export function fmt(template: string, vars: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
