"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Dict, Locale } from "@/features/design/lib/i18n";
import { lh } from "@/features/design/lib/i18n";

interface Ctx {
  locale: Locale;
  t: Dict;
}
const LocaleContext = createContext<Ctx | null>(null);

export function LocaleProvider({
  locale,
  t,
  children,
}: Ctx & { children: ReactNode }) {
  return (
    <LocaleContext.Provider value={{ locale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return { ...ctx, href: (path: string) => path };
}

export { fmt } from "@/features/design/lib/format";
