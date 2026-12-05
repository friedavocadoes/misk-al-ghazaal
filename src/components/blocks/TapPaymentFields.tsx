"use client";

import { useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { ApplePayButtonProps } from "@tap-payments/apple-pay-button";
import { tapPhone } from "@/lib/checkout-payment";

export type TapBrowserConfig = { publicKey: string; merchantId: string };
export type TapCardHandle = { tokenize: () => Promise<string> };
export type TapFieldStatus = "loading" | "ready" | "invalid" | "unavailable";
type SDK = typeof import("@tap-payments/card-sdk");
type AppleSDK = typeof import("@tap-payments/apple-pay-button");

export function TapPaymentFields({ config, method, total, locale, name, email, phone, ref, onAppleToken, onStatus, disabled }: {
  config: TapBrowserConfig; method: "card" | "apple_pay"; total: number; locale: "en" | "ar";
  name: string; email: string; phone: string; ref: Ref<TapCardHandle>;
  onAppleToken: (token: string) => Promise<void>; disabled: boolean;
  onStatus: (status: TapFieldStatus) => void;
}) {
  const id = `tap-${useId().replace(/:/g, "")}`;
  const [cardSdk, setCardSdk] = useState<SDK | null>(null);
  const [appleSdk, setAppleSdk] = useState<AppleSDK | null>(null);
  const [appleOptions, setAppleOptions] = useState<ApplePayButtonProps | null>(null);
  const loaded = method === "card" ? Boolean(cardSdk) : Boolean(appleSdk);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [configurationError, setConfigurationError] = useState(false);
  const pending = useRef<{ resolve: (token: string) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> } | null>(null);
  const onToken = useRef(onAppleToken);
  const report = useRef(onStatus);
  const ar = locale === "ar";
  useEffect(() => { onToken.current = onAppleToken; }, [onAppleToken]);
  useEffect(() => { report.current = onStatus; }, [onStatus]);
  useEffect(() => {
    let active = true;
    // Both packages access window at module scope: load only in the browser.
    const sdkImport = method === "card"
      ? import("@tap-payments/card-sdk").then(sdk => { if (active) setCardSdk(sdk); })
      : import("@tap-payments/apple-pay-button").then(sdk => { if (active) setAppleSdk(sdk); });
    sdkImport.catch(() => { if (active) { setError(true); report.current("unavailable"); } });
    return () => { active = false; };
  }, [method]);
  useEffect(() => {
    if (loaded) return;
    const timer = setTimeout(() => { setError(true); report.current("unavailable"); }, 15000);
    return () => clearTimeout(timer);
  }, [loaded]);

  useImperativeHandle(ref, () => ({ tokenize: () => new Promise<string>((resolve, reject) => {
    if (!ready || !cardSdk || method !== "card" || pending.current) {
      reject(new Error("Payment fields are unavailable"));
      return;
    }
    const timer = setTimeout(() => {
      pending.current = null;
      reject(new Error("Please check your card details and try again"));
    }, 15000);
    pending.current = { resolve, reject, timer };
    try { cardSdk.tokenize(); } catch {
      clearTimeout(timer); pending.current = null; reject(new Error("Payment fields are unavailable"));
    }
  }) }), [ready, method, cardSdk]);

  useEffect(() => {
    if (!loaded) return;
    let active = true;
    let initialized = false;
    let unmount: (() => void) | undefined;
    const watchdog = setTimeout(() => {
      if (active) { setError(true); report.current("unavailable"); }
    }, 15000);
    const fail = (data?: unknown) => {
      if (!active) return;
      const code = String(Array.isArray(data) ? data[0]?.code ?? "" : (data as { errors?: { code?: unknown }[] })?.errors?.[0]?.code ?? "");
      const configuration = code === "1220";
      setConfigurationError(configuration);
      if (/^\d{3,6}$/.test(code)) console.warn("Tap payment SDK error", { method, code, origin: window.location.origin });
      clearTimeout(watchdog);
      setError(true);
      report.current(initialized && !configuration ? (method === "apple_pay" ? "ready" : "invalid") : "unavailable");
      if (pending.current) {
        clearTimeout(pending.current.timer);
        pending.current.reject(new Error("Please check your payment details and try again"));
        pending.current = null;
      }
    };
    const success = async (data: unknown) => {
      if (!active) return;
      const token = (data as { id?: unknown })?.id;
      if (typeof token !== "string" || !/^tok_[a-zA-Z0-9_-]{1,150}$/.test(token)) {
        fail();
        if (method === "apple_pay") throw new Error("Invalid payment token");
        return;
      }
      setError(false);
      if (method === "apple_pay") {
        try { await onToken.current(token); } catch (error) { fail(); throw error; }
      }
      else if (pending.current) {
        clearTimeout(pending.current.timer);
        pending.current.resolve(token);
        pending.current = null;
      }
    };
    const [first, ...rest] = name.trim().split(/\s+/);
    const number = tapPhone(phone);
    const customer = {
      name: [{ lang: locale, locale, first, last: rest.join(" ") }],
      nameOnCard: name, editable: true,
      contact: { email: email || undefined, phone: number ? { countryCode: number.country_code, number: number.number } : undefined },
    };
    const init = setTimeout(() => {
      if (!active) return;
      setError(false); setConfigurationError(false); setReady(false); report.current("loading");
      try {
        if (method === "card") {
          const sdk = cardSdk;
          if (!sdk) { fail(); return; }
          unmount = sdk.renderTapCard(id, {
            publicKey: config.publicKey, merchant: { id: config.merchantId },
            transaction: { amount: total, currency: sdk.Currencies.AED },
            customer: { ...customer, name: [{ lang: ar ? sdk.Locale.AR : sdk.Locale.EN, first, last: rest.join(" ") }] },
            acceptance: { supportedCards: ["CREDIT", "DEBIT"], supportedBrands: ["VISA", "MASTERCARD", "AMERICAN_EXPRESS"] },
            fields: { cardHolder: true }, addons: { loader: true, saveCard: false, displayPaymentBrands: true },
            interface: { locale: ar ? sdk.Locale.AR : sdk.Locale.EN, theme: sdk.Theme.LIGHT, edges: sdk.Edges.CURVED, direction: ar ? sdk.Direction.RTL : sdk.Direction.LTR },
            onReady: () => { if (active) { initialized = true; clearTimeout(watchdog); setReady(true); report.current("invalid"); } },
            // V2 invokes both callbacks: onValidInput(valid), onInvalidInput(!valid).
            onValidInput: valid => { if (active) { setError(false); report.current(valid === false ? "invalid" : "ready"); } },
            onInvalidInput: invalid => { if (active) report.current(invalid === false ? "ready" : "invalid"); },
            onError: fail, onSuccess: success,
          }).unmount;
        } else {
          if (!appleSdk) { fail(); return; }
          setAppleOptions({
            debug: false, scope: appleSdk.Scope.TapToken, environment: appleSdk.Environment.Production, publicKey: config.publicKey,
            merchant: { id: config.merchantId, domain: window.location.hostname },
            acceptance: { supportedBrands: [appleSdk.SupportedNetworks.visa, appleSdk.SupportedNetworks.mastercard, appleSdk.SupportedNetworks.amex] },
            features: { supportsCouponCode: false }, customer,
            transaction: { amount: total.toFixed(2), currency: "AED" },
            interface: { locale: ar ? appleSdk.Locale.AR : appleSdk.Locale.EN, theme: appleSdk.ThemeMode.DARK, type: appleSdk.ButtonType.PAY, edges: appleSdk.Edges.CURVED },
            onReady: () => { if (active) { initialized = true; clearTimeout(watchdog); setReady(true); report.current("ready"); } },
            onCancel: () => { if (active && initialized) { setError(false); report.current("ready"); } },
            onError: fail, onSuccess: success,
          });
        }
      } catch { fail(); }
    }, 0);
    return () => {
      active = false; clearTimeout(init); clearTimeout(watchdog);
      if (pending.current) {
        clearTimeout(pending.current.timer);
        pending.current.reject(new Error("Payment details changed"));
        pending.current = null;
      }
      try {
        unmount?.();
        if (method === "apple_pay") appleSdk?.abortApplePaySession();
      } catch { /* The SDK may already have closed its frame or wallet session. */ }
    };
  }, [loaded, cardSdk, appleSdk, config.publicKey, config.merchantId, method, total, locale, ar, name, email, phone, id]);

  const ApplePayButton = appleSdk?.ApplePayButton;
  return <div className={method === "apple_pay" ? "checkout-wallet-action" : "checkout-panel checkout-secure-fields"} aria-busy={!ready && !error}>
    <div inert={disabled} id={id} className="min-h-16">{method === "apple_pay" && ApplePayButton && appleOptions && <ApplePayButton {...appleOptions} />}</div>
    {error && <p role="alert" className="mt-2 text-xs text-red-700">{configurationError
      ? (ar ? "الدفع الآمن غير متاح لهذا المتجر حالياً. اختر طريقة دفع أخرى." : "Secure payment is currently unavailable for this store. Please choose another payment method.")
      : ready
      ? (ar ? "تحقق من بيانات الدفع وأعد المحاولة." : "Check your payment details and try again.")
      : method === "apple_pay"
        ? (ar ? "تعذر بدء Apple Pay. أعد المحاولة أو اختر طريقة دفع أخرى." : "Apple Pay couldn’t start. Retry or choose another payment method.")
        : (ar ? "تعذر تحميل نموذج البطاقة الآمن. أعد المحاولة أو اختر طريقة دفع أخرى." : "The secure card form couldn’t load. Retry or choose another payment method.")}</p>}
    {!ready && !error && <p role="status" className="text-xs text-fog">{ar ? "جارٍ تحميل الدفع الآمن…" : "Loading secure payment…"}</p>}
  </div>;
}
