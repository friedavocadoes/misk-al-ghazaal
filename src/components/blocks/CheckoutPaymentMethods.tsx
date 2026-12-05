"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import type { TapBrowserConfig } from "./TapPaymentFields";
import { Banknote, CreditCard, Wallet, LockKeyhole, Info } from "lucide-react";
import { TAP_METHODS, type CheckoutMethod, type PaymentLimits, type PaymentOptions, type PaymentRestriction } from "@/lib/checkout-payment";
import { formatAED } from "@/lib/utils";

export function useCheckoutPaymentOptions(active: boolean) {
  const [methods, setMethods] = useState<PaymentOptions | null>(null);
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [appleConfigured, setAppleConfigured] = useState<boolean | null>(null);
  const [sandbox, setSandbox] = useState(false);
  const [sdk, setSdk] = useState<TapBrowserConfig | null>(null);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    fetch("/api/checkout/payment/options", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(async config => {
        if (controller.signal.aborted) return;
        const matchesOrigin = config?.origin === window.location.origin;
        setMethods(matchesOrigin ? config.methods : {});
        setSandbox(matchesOrigin && config.sandbox === true);
        setSdk(matchesOrigin ? config.sdk ?? null : null);
        const apple = (window as Window & { ApplePaySession?: { canMakePayments: () => boolean } }).ApplePaySession;
        try { setAppleAvailable(apple?.canMakePayments() === true); } catch { setAppleAvailable(false); }
        if (matchesOrigin && config.sdk && config.methods?.apple_pay) {
          try {
            const response = await fetch("/.well-known/apple-developer-merchantid-domain-association", { signal: controller.signal, cache: "no-store" });
            const content = await response.text();
            if (!controller.signal.aborted) setAppleConfigured(response.ok && content.trim().length >= 64 && !/^\s*</.test(content));
          } catch { if (!controller.signal.aborted) setAppleConfigured(false); }
        } else if (!controller.signal.aborted) setAppleConfigured(true);
      })
      .catch(() => { if (!controller.signal.aborted) { setMethods({}); setSandbox(false); setSdk(null); } });
    return () => controller.abort();
  }, [active]);
  return { methods, appleAvailable, appleConfigured, sandbox, sdk };
}

export function checkoutPaymentReason(reason: PaymentRestriction, limits: PaymentLimits | undefined, ar: boolean) {
  switch (reason) {
    case "unavailable": return ar ? "طريقة الدفع هذه غير متاحة حالياً." : "This payment method is currently unavailable.";
    case "minimum": return ar ? `الحد الأدنى للدفع بهذه الطريقة ${formatAED(limits?.min ?? 0)}.` : `Available on totals of ${formatAED(limits?.min ?? 0)} or more.`;
    case "maximum": return ar ? `الحد الأقصى للدفع بهذه الطريقة ${formatAED(limits?.max ?? 0)}.` : `Available on totals up to ${formatAED(limits?.max ?? 0)}.`;
    case "uae": return ar ? "متاح للتوصيل داخل الإمارات." : "Available for delivery within the UAE.";
    case "mobile": return ar ? "اختر ‎+971 في بيانات التوصيل وأدخل رقم هاتف متحرك إماراتياً مثل 50 123 4567." : "In delivery details, select +971 and enter a UAE mobile number, for example 50 123 4567.";
    case "apple": return ar ? "استخدم جهازاً ومتصفحاً يدعمان Apple Pay." : "Use a device and browser that support Apple Pay.";
  }
}

export function tapMerchantMismatchMessage(ar: boolean) {
  return ar ? "مفتاح Tap ومعرّف التاجر مرتبطان بحسابين مختلفين. صحّح بيانات Tap في إعدادات النشر ثم أعد المحاولة."
    : "The Tap secret and Merchant ID belong to different accounts. Update the Tap credentials in your deployment and try again.";
}

const onlineMethods = {
  card: { en: "Credit or debit card", ar: "بطاقة ائتمان أو خصم", images: ["visa", "mastercard"] },
  apple_pay: { en: "Apple Pay", ar: "Apple Pay", images: ["apple-pay"] },
  tabby: { en: "Pay later with Tabby", ar: "ادفع لاحقاً مع تابي", images: ["tabby"] },
  tamara: { en: "Pay later with Tamara", ar: "ادفع لاحقاً مع تمارا", images: ["tamara"] },
} as const;

export function CheckoutPaymentMethods({ ar, selected, choose, disabled, describe, sandbox, loading = false }: {
  ar: boolean;
  selected: CheckoutMethod;
  choose: (method: CheckoutMethod) => void;
  disabled: boolean;
  describe: (method: typeof TAP_METHODS[number]) => string | undefined;
  sandbox: boolean;
  loading?: boolean;
}) {
  return (
    <fieldset disabled={disabled} aria-busy={loading} className="checkout-panel checkout-payment-methods">
      <legend className="sr-only">{ar ? "طريقة الدفع" : "Payment method"}</legend>
      <div className="checkout-section-heading"><span className="checkout-section-icon"><Wallet size={20}/></span><div><h3>{ar?"طريقة الدفع":"Payment method"}</h3><p>{ar?"اختر الخيار الأنسب لك.":"Select the option that suits you."}</p></div></div>
      {loading&&<p className="checkout-method-loading" role="status">{ar?"جارٍ تحميل خيارات الدفع…":"Checking payment options…"}</p>}
      {sandbox && <p className="checkout-payment-notice"><Info size={17} aria-hidden/> <span>
        {ar ? "وضع اختبار Tap المحلي. اختر طريقة دفع إلكترونية لإجراء دفعة تجريبية. الدفع عند الاستلام ينشئ طلباً فعلياً."
          : "Local test mode. Online methods use Tap sandbox payments. Cash on delivery places a real order."}
      </span></p>}
      <div className="checkout-method-list">{(["cod", ...TAP_METHODS] as const).map(method => {
        const online = method === "cod" ? null : onlineMethods[method];
        const reason = method === "cod" ? undefined : describe(method);
        const label = online ? (ar ? online.ar : online.en) : (ar ? "الدفع عند الاستلام" : "Cash on delivery");
        const detail = reason ?? (method === "tabby" || method === "tamara"
          ? (ar ? "يحدد مزود التقسيط الأهلية النهائية عند الدفع." : "The installment provider confirms eligibility at payment.")
          : undefined);
        return (
          <label key={method} className="checkout-method-option" data-selected={selected===method} data-disabled={!!reason}>
            <input type="radio" name="payment" value={method} checked={selected === method} disabled={Boolean(reason)}
              onChange={() => choose(method)} aria-labelledby={`payment-${method}-label`}
              aria-describedby={detail ? `payment-${method}-detail` : undefined} className="checkout-method-radio" />
            <span className="checkout-method-icon">{method==="cod"?<Banknote size={21}/>:method==="card"?<CreditCard size={21}/>:<Wallet size={21}/>}</span>
            <span className="checkout-method-copy">
              <span id={`payment-${method}-label`} className="checkout-method-label">{label}</span>
              {detail && <span id={`payment-${method}-detail`} className="checkout-method-detail">{detail}</span>}
            </span>
            {online && <span className="checkout-method-brands" aria-hidden>
              {online.images.map(file => <span key={file} className="checkout-method-brand">
                <Image src={`/payment/${file}.svg`} alt="" width={40} height={20} unoptimized className="h-full w-full object-contain" />
              </span>)}
            </span>}
          </label>
        );
      })}</div>
      {sandbox && selected === "card" && !describe("card") && (
        <div className="checkout-payment-test-card">
          <p className="font-medium text-ink">{ar ? "بطاقة Visa لاختبار الدفع" : "Visa test card"}</p>
          <p dir="ltr" className="select-all text-start tabular-nums">4508 7500 1574 1019</p>
          <p>{ar ? "الانتهاء 01/39 · رمز الأمان 100. اختر نجاح المصادقة في شاشة الاختبار أو أدخل 1234 إذا طُلب رمز." : "Expiry 01/39 · CVV 100. Choose successful authentication in the simulator, or enter 1234 if prompted for a code."}</p>
          <a className="underline underline-offset-4" href="https://developers.tap.company/reference/testing-cards" target="_blank" rel="noreferrer">
            {ar ? "بطاقات اختبار Tap" : "Tap test cards"}
          </a>
        </div>
      )}
      <p className="checkout-payment-security"><LockKeyhole size={15} aria-hidden/>{selected==="cod"?(ar?"ادفع عند وصول طلبك.":"Pay when your order arrives."):(ar?"تُستكمل المدفوعات الإلكترونية عبر Tap Payments.":"Payments are secured by Tap Payments.")}</p>
    </fieldset>
  );
}
