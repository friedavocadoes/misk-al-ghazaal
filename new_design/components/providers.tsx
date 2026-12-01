'use client';
import { createContext, useContext, type ReactNode } from 'react';
import type { Dict, Locale } from '@/lib/i18n';
import { lh } from '@/lib/i18n';

interface Ctx {
  locale: Locale;
  t: Dict;
}
const LocaleContext = createContext<Ctx | null>(null);

export function LocaleProvider({ locale, t, children }: Ctx & { children: ReactNode }) {
  return <LocaleContext.Provider value={{ locale, t }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside LocaleProvider');
  return { ...ctx, href: (path: string) => lh(ctx.locale, path) };
}

export { fmt } from '@/lib/format';
