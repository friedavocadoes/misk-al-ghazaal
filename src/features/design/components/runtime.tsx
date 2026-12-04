"use client";
import {SampleExperience} from "@/components/blocks/SampleExperience";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product, Banner, Lineup, Category } from "@/lib/types";
import type { StorefrontSettings } from "@/lib/storefront-settings-model";
import { catalogFunctions, toDesignProduct } from "../lib/catalog";
import { LocaleProvider } from "./providers";
import { getDict, type Dict } from "../lib/i18n";
const Runtime = createContext<
  | (ReturnType<typeof catalogFunctions> & {
      settings: StorefrontSettings;
      campaigns: Banner[];
      lineups: Lineup[];
      collections: Category[];
      paymentMethods: string[];
      open: boolean;
      setOpen: (open: boolean) => void;
    })
  | null
>(null);
export function DesignRuntime({
  products,
  settings,
  campaigns,
  lineups,
  collections,
  locale,
  children,
}: {
  products: Product[];
  settings: StorefrontSettings;
  campaigns: Banner[];
  lineups: Lineup[];
  collections: Category[];
  locale: "en" | "ar";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<string[]>([]);
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/checkout/payment/options", {
      signal: abort.signal,
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d) => setPaymentMethods(Object.keys(d.methods ?? {})))
      .catch(() => {});
    return () => abort.abort();
  }, []);
  const catalog = useMemo(
    () =>
      catalogFunctions(
        products.map((p, i) => ({ ...toDesignProduct(p, locale, i), locale })),
      ),
    [products, locale],
  );
  const t = useMemo(() => {
    const dict = JSON.parse(JSON.stringify(getDict(locale))) as Dict;
    for (const [key, value] of Object.entries(settings.content)) {
      if (!key.endsWith(`.${locale}`)) continue;
      const path = key.slice(0, -3).split(".");
      let target: Record<string, unknown> = dict as unknown as Record<
        string,
        unknown
      >;
      for (const part of path.slice(0, -1)) {
        if (!target[part] || typeof target[part] !== "object") break;
        target = target[part] as Record<string, unknown>;
      }
      const last = path.at(-1)!;
      if (typeof target[last] === "string") target[last] = value;
    }
    return dict;
  }, [settings.content, locale]);
  return (
    <Runtime.Provider
      value={{
        ...catalog,
        settings,
        campaigns,
        lineups,
        collections,
        paymentMethods,
        open,
        setOpen,
      }}
    >
      <LocaleProvider locale={locale} t={t}>
        <SampleExperience>{children}</SampleExperience>
      </LocaleProvider>
    </Runtime.Provider>
  );
}
export function useCatalog() {
  const ctx = useContext(Runtime);
  if (!ctx) throw Error("Storefront runtime is missing");
  return ctx;
}
export function useStorefrontSettings() {
  return useCatalog().settings;
}
