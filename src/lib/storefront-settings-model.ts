import {normalizeDeliveryWindows,type DeliveryTimeWindow} from "./checkout-delivery-options";
/** Public, serializable storefront configuration. Never put credentials here. */
export const STOREFRONT_FEATURES = [
  "gifts",
  "checkoutGifts",
  "giftWrap",
  "giftCards",
  "compare",
  "glossary",
  "authenticity",
  "press",
  "discoverySet",
  "corporateGifting",
  "recentlyViewed",
  "pairings",
  "scentProfile",
  "dispatchCountdown",
] as const;
export type StorefrontFeature = (typeof STOREFRONT_FEATURES)[number];
export interface StorefrontSettings {
  deliveryTimeWindows: DeliveryTimeWindow[];
  shippingFee: number;
  freeShippingEnabled: boolean;
  freeShippingMinimum: number;
  minimumOrderValue: number;
  deliveryText: string;
  deliveryTextAr: string;
  returnsText: string;
  returnsTextAr: string;
  showDeliveryPromise: boolean;
  dispatchCutoffHour: number | null;
  giftWrapPrice: number;
  giftWrapTitle: string;
  giftWrapTitleAr: string;
  giftWrapBody: string;
  giftWrapBodyAr: string;
  features: Record<StorefrontFeature, boolean>;
  /** Text/media/links for every new concept; keys are documented in the admin. */
  content: Record<string, string>;
}
export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  deliveryTimeWindows: normalizeDeliveryWindows(undefined),
  shippingFee: 26,
  freeShippingEnabled: true,
  freeShippingMinimum: 200,
  minimumOrderValue: 0,
  deliveryText: "Delivery across the UAE",
  deliveryTextAr: "التوصيل داخل الإمارات",
  returnsText: "Contact us for assistance with your order.",
  returnsTextAr: "تواصل معنا للمساعدة في طلبك.",
  showDeliveryPromise: true,
  dispatchCutoffHour: null,
  giftWrapPrice: 15,
  giftWrapTitle: "A gift, considered.",
  giftWrapTitleAr: "هدية بكل عناية.",
  giftWrapBody:
    "We are preparing our gift wrapping experience. Contact us to discuss your gift.",
  giftWrapBodyAr:
    "نعمل على تجهيز تجربة تغليف الهدايا. تواصل معنا لنتحدث عن هديتك.",
  features: {
    gifts: true,
    checkoutGifts: true,
    giftWrap: false,
    giftCards: false,
    compare: true,
    glossary: true,
    authenticity: true,
    press: false,
    discoverySet: false,
    corporateGifting: true,
    recentlyViewed: true,
    pairings: false,
    scentProfile: false,
    dispatchCountdown: false,
  },
  content: {},
};
export function normalizeStorefrontSettings(raw: unknown): StorefrontSettings {
  const r =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_STOREFRONT_SETTINGS;
  const number = (key: keyof StorefrontSettings) =>
    typeof r[key] === "number" &&
    Number.isFinite(r[key]) &&
    (r[key] as number) >= 0
      ? Math.round((r[key] as number) * 100) / 100
      : (d[key] as number);
  const string = (key: keyof StorefrontSettings) =>
    typeof r[key] === "string"
      ? (r[key] as string).slice(0, 10000)
      : (d[key] as string);
  const flags =
    r.features && typeof r.features === "object"
      ? (r.features as Record<string, unknown>)
      : {};
  const content: Record<string, string> = {};
  if (r.content && typeof r.content === "object" && !Array.isArray(r.content))
    for (const [k, v] of Object.entries(r.content))
      if (typeof v === "string" && k.length <= 120)
        content[k] = v.slice(0, 20000);
  return {
    deliveryTimeWindows: normalizeDeliveryWindows(r.deliveryTimeWindows),
    shippingFee: number("shippingFee"),
    freeShippingEnabled:
      typeof r.freeShippingEnabled === "boolean"
        ? r.freeShippingEnabled
        : d.freeShippingEnabled,
    freeShippingMinimum: number("freeShippingMinimum"),
    minimumOrderValue: number("minimumOrderValue"),
    deliveryText: string("deliveryText"),
    deliveryTextAr: string("deliveryTextAr"),
    returnsText: string("returnsText"),
    returnsTextAr: string("returnsTextAr"),
    showDeliveryPromise:
      typeof r.showDeliveryPromise === "boolean"
        ? r.showDeliveryPromise
        : d.showDeliveryPromise,
    dispatchCutoffHour:
      typeof r.dispatchCutoffHour === "number" &&
      Number.isInteger(r.dispatchCutoffHour) &&
      r.dispatchCutoffHour >= 0 &&
      r.dispatchCutoffHour <= 23
        ? r.dispatchCutoffHour
        : null,
    giftWrapPrice: number("giftWrapPrice"),
    giftWrapTitle: string("giftWrapTitle"),
    giftWrapTitleAr: string("giftWrapTitleAr"),
    giftWrapBody: string("giftWrapBody"),
    giftWrapBodyAr: string("giftWrapBodyAr"),
    features: Object.fromEntries(
      STOREFRONT_FEATURES.map((k) => [
        k,
        typeof flags[k] === "boolean" ? flags[k] : d.features[k],
      ]),
    ) as StorefrontSettings["features"],
    content,
  };
}
export function shippingFor(subtotal: number, settings: StorefrontSettings) {
  return subtotal === 0 ||
    (settings.freeShippingEnabled && subtotal >= settings.freeShippingMinimum)
    ? 0
    : settings.shippingFee;
}
