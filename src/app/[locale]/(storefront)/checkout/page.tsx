"use client";
import {DEFAULT_DELIVERY_TIME_WINDOWS} from "@/lib/checkout-delivery-options";
import {CheckoutField} from "@/components/blocks/CheckoutField";
import {contactIssues,checkoutFieldMessage} from "@/lib/checkout-validation";
import {useCatalog} from "@/features/design/components/runtime";
import { TapPaymentFields, type TapCardHandle, type TapFieldStatus } from "@/components/blocks/TapPaymentFields";
import { haptic } from "@/lib/haptics";
import { rememberFeedback } from "@/lib/analytics/survey-memory";
import { markPurchase } from "@/lib/analytics/client";
import {CartStockNotice, StockCheckoutGuard} from "@/components/blocks/CartStockNotice";
import type {CartStockIssue} from "@/lib/pricing";

import { useEffect, useMemo, useRef, useState } from "react";
import { CHECKOUT_TERMS_VERSION } from "@/lib/checkout-terms";
import { LegalLinks } from "@/components/blocks/LegalLinks";
import { Link } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Loader2, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAED } from "@/lib/utils";
import { useCart } from "@/lib/cart";
import { useCartMeta, cartVariantMeta } from "@/lib/cart-meta";
import { DeliveryAddress } from "@/components/blocks/DeliveryAddress";
import {SelectedSampleRows,EditSamples} from "@/components/blocks/SampleExperience";
import {readSamples} from "@/lib/sample-tiers";
import { CheckoutOffers } from "@/components/blocks/CheckoutOffers";
import { celebrate } from "@/lib/confetti";
import { DIAL_CODES, combinePhone, splitPhone, DEFAULT_DIAL } from "@/lib/dial-codes";
import type { Locale } from "@/i18n/routing";
import type { Coupon, DeliveryAnswer, DeliveryCountry, Quote } from "@/lib/types";
import { OrderReceived, type ReceivedOrder } from "@/components/blocks/OrderReceived";
import { cn } from "@/lib/utils";
import { addressIsSupported, addressSummary, type SavedAddress } from "@/lib/saved-address";
import { CheckoutItems } from "@/components/blocks/CheckoutItems";
import { CheckoutPaymentMethods, checkoutPaymentReason, tapMerchantMismatchMessage, useCheckoutPaymentOptions } from "@/components/blocks/CheckoutPaymentMethods";
import { checkoutPaymentStatusPath, checkoutPhoneInput, forgetPaymentProof, paymentBag, paymentRestriction, readPaymentProof, PAYMENT_ATTEMPT_KEY, TAP_MERCHANT_MISMATCH, type BrowserPayment, type CheckoutMethod, type TapMethod } from "@/lib/checkout-payment";

const inputCls =
  "w-full rounded-[2px] border border-ink/20 bg-white px-4 py-3 text-sm text-ink placeholder:text-fog focus:border-gold focus:outline-none";

export default function CheckoutPage() {
  const t = useTranslations("Checkout");
  const locale = (useLocale() === "ar" ? "ar" : "en") as Locale;
  const ar = locale === "ar";
  const [step, setStep] = useState<"contact" | "delivery" | "payment">("contact");
  const {settings}=useCatalog();
  const deliveryWindows=settings.deliveryTimeWindows??DEFAULT_DELIVERY_TIME_WINDOWS;
  const checkoutGifts=settings.features.checkoutGifts??true;
  const [furthest,setFurthest]=useState(0);
  const [contactSubmitted,setContactSubmitted]=useState(false);
  const [deliverySubmitted,setDeliverySubmitted]=useState(false);
  const [contactTouched,setContactTouched]=useState<Record<string,boolean>>({});
  const [deliveryTime,setDeliveryTime]=useState(deliveryWindows[0]?.id??"");
  const [isGift,setIsGift]=useState(false);
  const [giftMessage,setGiftMessage]=useState("");
  const [hideGiftPrices,setHideGiftPrices]=useState(true);
  const [method, setMethod] = useState<CheckoutMethod>("cod");
  const { methods, appleAvailable, sandbox, sdk } = useCheckoutPaymentOptions(step === "payment");
  const [hostedMethod, setHostedMethod] = useState<CheckoutMethod | null>(null);
  const [paymentFieldsVersion, setPaymentFieldsVersion] = useState(0);
  const [unavailableMethods, setUnavailableMethods] = useState<TapMethod[]>([]);
  const [fieldStatus, setFieldStatus] = useState<{ method: CheckoutMethod; status: TapFieldStatus } | null>(null);
  const cardFields = useRef<TapCardHandle>(null);
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const goToStep = (next: typeof step) => {
    setStep(next);

  };
  const previousStep=useRef(step);
  useEffect(()=>{
    if(previousStep.current===step)return;
    previousStep.current=step;
    const frame=requestAnimationFrame(()=>{
      const heading=stepTitle.current;if(!heading)return;
      heading.focus({preventScroll:true});
      const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const lenis=(window as Window&{__lenis?:{scrollTo:(target:HTMLElement,options:{offset:number;immediate:boolean;force:boolean})=>void}}).__lenis;
      if(lenis)lenis.scrollTo(heading,{offset:-120,immediate:reduced,force:true});
      else heading.scrollIntoView({behavior:reduced?"auto":"smooth",block:"start"});
    });return()=>cancelAnimationFrame(frame);
  },[step]);
  const { lines, clear, hydrated } = useCart();
  const { meta } = useCartMeta(lines.map((l) => l.productSlug));

  const [userId, setUserId] = useState<string | null>(null);
  const [savePhone, setSavePhone] = useState(true);
  const [whatsappOptIn,setWhatsappOptIn]=useState(true);
  const [addrReady, setAddrReady] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressChoice, setAddressChoice] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [dial, setDial] = useState(DEFAULT_DIAL);
  const [national, setNational] = useState("");
  const phoneTouched = useRef(false);
  const phone = combinePhone(dial, national);
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Dubai");
  const [emirate, setEmirate] = useState("Dubai");
  const [notes, setNotes] = useState("");
  const [countries, setCountries] = useState<DeliveryCountry[]>([]);
  const [countriesReady, setCountriesReady] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryAnswer | null>(null);
  const [deliveryValid, setDeliveryValid] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponState, setCouponState] = useState<"idle" | "checking" | "ok" | "bad" | "min">("idle");
  const [referral, setReferral] = useState("");
  const [appliedReferral, setAppliedReferral] = useState("");
  const [referralState, setReferralState] = useState<"idle" | "checking" | "ok" | "bad">("idle");
  const [referralOpen, setReferralOpen] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [referralError, setReferralError] = useState("");
  const [offersResult,setOffersResult]=useState<{request:string;offers:Coupon[];failed:boolean}>({request:"",offers:[],failed:false});
  const [offersAttempt,setOffersAttempt]=useState(0);
  const offersRequest=`${userId??"guest"}:${offersAttempt}`;
  const offers=offersResult.offers;
  const offersLoading=offersResult.request!==offersRequest;
  const offersFailed=!offersLoading&&offersResult.failed;
  const offersRef = useRef<HTMLElement>(null);
  const prevCouponState = useRef(couponState);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [placing, setPlacing] = useState(false);
  const submitting = useRef(false);
  const [orderError, setOrderError] = useState("");
  const [done, setDone] = useState<ReceivedOrder | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const resumePayment = () => {
      const previous = readPaymentProof();
      if (!previous || previous.settled) return false;
      window.location.replace(checkoutPaymentStatusPath(locale, previous.id));
      return true;
    };
    if (resumePayment()) return;
    window.addEventListener("pageshow", resumePayment);
    fetch("/api/account/profile", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const profile = await response.json();
        if (controller.signal.aborted) return;
        setUserId(profile.userId);
        if (profile.email) setEmail((value) => value || profile.email);
        if (profile.name) setName((value) => value || profile.name);
        if (profile.phone && !phoneTouched.current) {
          const { dial, national } = /^\s*00/.test(profile.phone)
            ? checkoutPhoneInput(profile.phone, DEFAULT_DIAL) : splitPhone(profile.phone);
          setDial(dial);
          setNational(national);
        }
        if (Array.isArray(profile.savedAddresses)) setSavedAddresses(profile.savedAddresses);
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setAddrReady(true); });
    fetch("/api/countries", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (Array.isArray(j?.countries)) setCountries(j.countries as DeliveryCountry[]);
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setCountriesReady(true); });
    // Pick up a code applied on a product page.
    try {
      const saved = localStorage.getItem("misk-coupon")?.trim().toUpperCase();
      if (saved) {
        queueMicrotask(()=>{setCoupon(saved);setAppliedCoupon(saved);setCouponState("checking");});
      }
    } catch {
      /* private mode — no handoff */
    }
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", resumePayment);
    };
  }, [locale]);

  useEffect(()=>{
    let cancelled=false;
    fetch("/api/coupons",{cache:"no-store"}).then(async response=>{if(!response.ok)throw Error("offers");return response.json();})
      .then(data=>{if(!cancelled)setOffersResult({request:offersRequest,offers:Array.isArray(data?.coupons)?data.coupons:[],failed:false});})
      .catch(()=>{if(!cancelled)setOffersResult({request:offersRequest,offers:[],failed:true});});
    return()=>{cancelled=true;};
  },[offersRequest]);

  const payload = useMemo(
    () => ({
      lines: lines.map((l) => ({ slug: l.productSlug, variantId: l.variantId, qty: l.qty })),
      email,
      couponCode: appliedCoupon,
      referralCode: appliedReferral,
      userId: userId ?? undefined,
    }),
    [lines, email, appliedCoupon, appliedReferral, userId],
  );

  const [stockIssues,setStockIssues]=useState<CartStockIssue[]>([]);
  const [quoteFailure,setQuoteFailure]=useState("");
  const [quoteLoading,setQuoteLoading]=useState(true);
  const [quoteAttempt,setQuoteAttempt]=useState(0);
  // Cancel stale quotes and always settle checking, including failed/repeated requests.
  useEffect(() => {
    const controller=new AbortController();let cancelled=false;
    queueMicrotask(()=>{if(!cancelled){setQuoteLoading(true);setQuoteFailure("");}});
    const id=setTimeout(async()=>{
      const timeout=setTimeout(()=>controller.abort(),12000);
      try{
        const r=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal});
        const j=await r.json().catch(()=>null);if(cancelled)return;
        if(r.ok && j?.quote){setStockIssues(j.stockIssues||[]);setQuote(j.quote);setCouponState(j.couponError?(j.couponError==="coupon:min"?"min":"bad"):appliedCoupon?"ok":"idle");setReferralState(j.referralError?"bad":appliedReferral?"ok":"idle");setCouponError(j.couponError||"");setReferralError(j.referralError||"");}
        else {setQuote(null);setQuoteFailure(typeof j?.error==="string"?j.error:"We couldn’t calculate your total. Please retry or check the items in your bag.");const err=typeof j?.error==="string"?j.error:"network";setCouponState(appliedCoupon?(err==="coupon:min"?"min":"bad"):"idle");setReferralState(appliedReferral?"bad":"idle");setCouponError(appliedCoupon?err:"");setReferralError(appliedReferral?err:"");}
      }catch{if(!cancelled){setQuote(null);setQuoteFailure("We couldn’t reach pricing. Please check your connection and retry.");setCouponState(appliedCoupon?"bad":"idle");setReferralState(appliedReferral?"bad":"idle");setCouponError("network");setReferralError("network");}}
      finally{clearTimeout(timeout);if(!cancelled)setQuoteLoading(false);}
    },appliedCoupon||appliedReferral?0:180);
    return()=>{cancelled=true;clearTimeout(id);controller.abort();};
  },[payload,appliedCoupon,appliedReferral,quoteAttempt]);

  const applyCoupon = () => {
    setQuoteAttempt(n=>n+1);
    const clean = coupon.trim().toUpperCase();
    // Empty apply = clear: a deleted code must never block checkout.
    setAppliedCoupon(clean);
    setCouponState(clean ? "checking" : "idle");
    if (!clean) setCouponError("");
  };
  const quickApply = (code: string) => {
    setQuoteAttempt(n=>n+1);
    setCoupon(code);
    setAppliedCoupon(code);
    setCouponState("checking");
  };
  const removeCoupon = () => {
    setCoupon("");
    setAppliedCoupon("");
    setCouponState("idle");
    setCouponError("");
    try {
      localStorage.removeItem("misk-coupon");
    } catch {
      /* ignore */
    }
  };
  const removeReferral = () => {
    setReferral("");
    setAppliedReferral("");
    setReferralState("idle");
  };
  const applyReferral = () => {
    setQuoteAttempt(n=>n+1);
    const clean = referral.trim().toUpperCase();
    setAppliedReferral(clean);
    setReferralState(clean ? "checking" : "idle");
  };
  // Clearing the field clears the code (applied codes never linger).
  const onCouponInput = (v: string) => {
    setCoupon(v.toUpperCase());
    if (!v.trim() && appliedCoupon) {
      setAppliedCoupon("");
      setCouponState("idle");
    }
  };
  const onReferralInput = (v: string) => {
    setReferral(v.toUpperCase());
    if (!v.trim() && appliedReferral) {
      setAppliedReferral("");
      setReferralState("idle");
    }
  };

  // Persist the applied code (PDP handoff) and celebrate/shake on
  // transitions only — re-quotes while bad must not re-shake.
  useEffect(() => {
    try {
      if (appliedCoupon) localStorage.setItem("misk-coupon", appliedCoupon);
      else localStorage.removeItem("misk-coupon");
    } catch {
      /* ignore */
    }
  }, [appliedCoupon]);

  useEffect(() => {
    const prev = prevCouponState.current;
    prevCouponState.current = couponState;
    if (couponState === "ok" && prev !== "ok" && offersRef.current) celebrate(offersRef.current);
  }, [couponState]);

  const couponReason = (): string => {
    if (couponState === "min") return t("couponMin");
    if (couponError === "coupon:login") return t("couponLogin");
    if (couponError === "coupon:used") return t("couponUsed");
    if (couponError === "coupon:expired") return t("couponExpired");
    if (couponError === "coupon:exhausted") return t("couponExhausted");
    if (couponError === "coupon:unknown") return t("couponUnknown");
    if (couponError === "coupon:inactive") return t("couponInactive");
    if (couponError === "coupon:early") return t("couponEarly");
    if (couponError === "coupon:personal") return t("couponPersonal");
    if (couponError === "coupon:repeat") return t("couponRepeat");
    return t("couponBad");
  };

  const referralReason = (): string => {
    if (referralError === "referral:off") return t("referralOff");
    if (referralError === "referral:self") return t("referralSelf");
    if (referralError === "referral:repeat") return t("referralRepeat");
    return t("referralBad");
  };

  const friendlyError = (raw: unknown): string => {
    const msg = typeof raw === "string" ? raw : "";
    if (msg === TAP_MERCHANT_MISMATCH) return sandbox ? tapMerchantMismatchMessage(ar) : t("serverError");
    if (msg.startsWith("coupon:")) return msg === "coupon:min" ? t("couponMin") : t("couponBad");
    if (msg.startsWith("referral:")) return t("referralBad");
    if(msg==="delivery:time_unavailable")return ar?"تغيّرت أوقات التوصيل المتاحة. يرجى تحديث الصفحة واختيار وقت آخر.":"Delivery time options changed. Please refresh checkout and choose an available time.";
    if(msg==="delivery:gift_unavailable")return ar?"خيار الهدايا غير متاح حالياً.":"Gift options are currently unavailable.";
    if (msg.startsWith("delivery:")) return t("deliveryNo");
    // Backend/config failures (RLS, keys) read as gibberish — translate.
    if (/row-level security|permission denied|secret|service_role|JWT|Failed fetch|fetch failed/i.test(msg)) {
      return t("serverError");
    }
    if(msg==="checkout:updating")return ar?"نعمل على تحديث صفحة الدفع. يرجى المحاولة بعد قليل.":"Checkout is being updated. Please try again shortly.";
    if (msg === "checkout:price") return ar ? "تغيّر الإجمالي. راجع المبلغ قبل الدفع." : "Your total changed. Review it before paying.";
    if (msg.startsWith("payment:")) return method === "cod"
      ? checkoutPaymentReason("unavailable", undefined, ar)
      : describePayment(method) ?? checkoutPaymentReason("unavailable", undefined, ar);
    if (msg === "terms:stale") return t("termsStale");
    return msg || t("orderError");
  };

  const hasMap = countries.length > 0;
  const supportedAddresses = hasMap
    ? savedAddresses.filter(({ address }) => addressIsSupported(address, countries))
    : savedAddresses;
  const selectedId = addressChoice ?? supportedAddresses[0]?.id;
  const selectedAddress = supportedAddresses.find(({ id }) => id === selectedId)?.address;
  const contactErrors=contactIssues({name,email,phone});
  if(!national.trim())contactErrors.phone="required";
  else if(national.replace(/^0+/,"").length<7)contactErrors.phone="phone";
  const contactComplete=!Object.values(contactErrors).some(Boolean);
  const addressComplete=Boolean(addrReady && countriesReady && (selectedAddress || (hasMap ? deliveryValid : address.trim() && city.trim() && emirate.trim())));
  const deliveryComplete=contactComplete&&addressComplete;
  const fieldError=(key:"name"|"email"|"phone",label:string)=>contactSubmitted||contactTouched[key]?checkoutFieldMessage(contactErrors[key],label,ar):"";
  const touchContact=(key:string)=>setContactTouched(v=>({...v,[key]:true}));
  const contactProps=(key:"name"|"email"|"phone",label:string)=>({id:`checkout-${key}`,"aria-invalid":!!fieldError(key,label),"aria-describedby":fieldError(key,label)?`checkout-${key}-error`:undefined});
  const steps=["contact","delivery","payment"] as const;
  const stepIndex=steps.indexOf(step);
  const navigateStep=(next:typeof step)=>{
    if(placing)return;
    const index=steps.indexOf(next);
    if(index>0){setContactSubmitted(true);if(!contactComplete){goToStep("contact");requestAnimationFrame(()=>document.querySelector<HTMLElement>('.checkout-contact-panel [aria-invalid="true"]')?.focus());return;}}
    if(index>1){setDeliverySubmitted(true);if(!addressComplete){goToStep("delivery");requestAnimationFrame(()=>document.querySelector<HTMLElement>('.checkout-delivery-panel [aria-invalid="true"]')?.focus());return;}}
    setFurthest(v=>Math.max(v,index));goToStep(next);
  };
  const preferredTime=deliveryWindows.find(w=>w.id===deliveryTime);
  const fallbackError=(value:string,label:string)=>deliverySubmitted?checkoutFieldMessage(value.trim()?undefined:"required",label,ar):"";

  const valid = deliveryComplete && quote && !quoteLoading && stockIssues.length === 0 && quote.subtotal >= (quote.minimumOrderValue ?? 0);

  const describePayment = (choice: TapMethod) => {
    if (methods === null || !quote || quoteLoading) return ar ? "جارٍ التحقق من التوفر…" : "Checking availability…";
    const limits = methods[choice];
    if (unavailableMethods.includes(choice)) return checkoutPaymentReason("unavailable", limits, ar);
    const reason = paymentRestriction(choice, limits, quote.total, selectedAddress?.countryCode ?? delivery?.countryCode ?? "", phone, appleAvailable);
    return reason ? checkoutPaymentReason(reason, limits, ar) : undefined;
  };
  const paymentReady = method === "cod" || !describePayment(method);
  const hosted = hostedMethod === method;
  const fieldsReady = !sdk || (method !== "card" && method !== "apple_pay") || hosted || (fieldStatus?.method === method && fieldStatus.status === "ready");
  const cardUnavailable = Boolean(sdk && method === "card" && !hosted && fieldStatus?.method === method && fieldStatus.status === "unavailable");
  const handlePlaceOrder = async (appleToken?: string, useHosted = hosted): Promise<boolean> => {
    if (submitting.current || !valid || !paymentReady || (!fieldsReady && !useHosted) || step !== "payment") return false;
    const previous = readPaymentProof();
    if (previous && !previous.settled) {
      window.location.assign(checkoutPaymentStatusPath(locale, previous.id));
      return false;
    }
    submitting.current = true;
    haptic("selection");
    if (!sandbox || method === "cod") {
      // eslint-disable-next-line react-hooks/purity -- Pay/Apple Pay event callback; never invoked during render.
      rememberFeedback({checkoutAttemptAt:Date.now()});
      window.dispatchEvent(new Event("analytics-checkout-attempt"));
    }
    setPlacing(true);
    setOrderError("");
    let attempt: BrowserPayment | undefined;
    let paymentStarted = false;
    try {
    const token = sdk && !useHosted && method === "card" ? await cardFields.current?.tokenize()
      : sdk && !useHosted && method === "apple_pay" ? appleToken : undefined;
    if (sdk && !useHosted && (method === "card" || method === "apple_pay") && !token) {
      setOrderError(ar ? "أكمل بيانات الدفع الآمن أولاً." : "Complete the secure payment details first.");
      return false;
    }
    // Structured delivery wins; legacy manual fields are the fallback
    // when the countries service is unreachable.
    const addr = selectedAddress ?? (delivery && deliveryValid ? delivery : null);
    const finalAddress = addr
      ? [addr.line,addr.building,addr.flat].filter(Boolean).join(", ")
      : address;
    const finalCity = addr ? addr.city : city;
    const finalState = addr ? addr.state : emirate;
    const samples = readSamples();
    if (method !== "cod") {
      attempt = {
        id: crypto.randomUUID(), key: crypto.randomUUID(), bag: paymentBag(lines),
        coupon: quote.couponCode, samples: JSON.stringify(samples),
      };
      sessionStorage.setItem(PAYMENT_ATTEMPT_KEY, JSON.stringify(attempt));
    }
    paymentStarted = Boolean(attempt);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkout_terms_version: CHECKOUT_TERMS_VERSION,
        payment_method: method,
        ...(token ? { payment_token: token } : {}),
        ...(useHosted ? { payment_ui: "hosted" } : {}),
        ...(attempt ? { payment_attempt: { id: attempt.id, key: attempt.key }, expected_total: quote.total, locale } : {}),
        customer_name: name,
        phone,
        email,
        address: finalAddress,
        address_line: addr?.line,
        address_building: addr?.building,
        address_flat: addr?.flat,
        delivery_time_window: deliveryTime||undefined,
        is_gift: checkoutGifts&&isGift,
        gift_message: checkoutGifts&&isGift?giftMessage:undefined,
        gift_hide_prices: checkoutGifts&&isGift&&hideGiftPrices,
        city: finalCity,
        emirate: finalState,
        notes,
        items: payload.lines,
        sample_ids: samples,
        coupon_code: quote?.couponCode || undefined,
        referral_code: quote?.referralCode || undefined,
        user_id: userId ?? undefined,
        save_phone: userId ? savePhone : undefined,
        whatsapp_opt_in: whatsappOptIn,
        country_code: addr ? addr.countryCode : undefined,
        state: finalState,
        postcode: addr ? addr.postcode : undefined,
        address_label: addr ? addr.label : undefined,
        lat: addr ? addr.lat : undefined,
        lng: addr ? addr.lng : undefined,
      }),
    });
    const j = await res.json().catch(() => null);
    if (attempt && res.ok && j?.state === "failed") {
      forgetPaymentProof(attempt.id);
      if (j.failureReason === "method_unavailable" && method !== "cod") setUnavailableMethods(current => current.includes(method) ? current : [...current, method]);
      setOrderError(j.failureReason === "customer_details"
        ? (ar ? "تحقق من الاسم والبريد الإلكتروني ورقم الهاتف في بيانات التوصيل." : "Check your name, email and phone in delivery details.")
        : (ar ? "تعذر بدء طريقة الدفع هذه مع Tap. اختر طريقة أخرى أو حاول لاحقاً." : "Tap couldn’t start this payment method. Choose another method or try again later."));
      return false;
    }
    if(attempt&&j?.error==="checkout:updating"){
      forgetPaymentProof(attempt.id);setOrderError(friendlyError(j.error));return false;
    }
    if (attempt && (res.ok || res.status >= 500)) {
      window.location.assign(res.ok && j?.url ? j.url : checkoutPaymentStatusPath(locale, attempt.id));
      return res.ok && (j?.state === "paid" || j?.state === "pending");
    }
    if (attempt) forgetPaymentProof(attempt.id);
    if (res.status === 409 && j?.error === "checkout:price") setQuoteAttempt(n => n + 1);
    if (res.ok && j?.order_no) {
      haptic("order");
      try { localStorage.removeItem("misk-samples");window.dispatchEvent(new Event("samples-change")); } catch { /* Storage may be disabled. */ }
      setDone({
        orderNo: j.order_no,
        orderUrl: j.order_url ?? undefined,
        total: Number(j.total ?? 0),
        recipient: name.trim(),
        deliveryAddress: addr ? addressSummary(addr) : [finalAddress, finalCity, finalState].filter(Boolean).join(", "),
        items: (j.items ?? []).map((item: { title: string; qty: number; unit: number; slug: string }) => ({
          ...item,
          image: meta[item.slug]?.image ?? "",
          lineupSlug: meta[item.slug]?.lineupSlug,
        })),
      });
      try {
        localStorage.removeItem("misk-coupon");
      } catch {
        /* ignore */
      }
      markPurchase(j.order_no);
      clear();
      return true;
    } else {
      haptic("error");
      setOrderError(friendlyError(j?.error));
      return false;
    }
    } catch {
      if (paymentStarted && attempt) {
        window.location.assign(checkoutPaymentStatusPath(locale, attempt.id));
        return false;
      }
      haptic("error");
      setOrderError(sdk && !useHosted && (method === "card" || method === "apple_pay")
        ? (ar ? "تحقق من بيانات الدفع الآمن وأعد المحاولة." : "Check the secure payment details and try again.")
        : (ar ? "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى." : "Couldn’t send your order. Please try again."));
      return false;
    }
    finally {
      submitting.current = false;
      setPlacing(false);
    }
  };

  if (done) {
    return <OrderReceived order={done} locale={locale} loggedIn={!!userId} />;
  }

  if (!hydrated) {
    return (
      <div className="checkout-surface mx-auto max-w-7xl px-5 py-10 md:px-8">
        <h1 className="font-display text-4xl text-ink">{t("title")}</h1>
        <p role="status" className="mt-4 flex items-center gap-2 text-sm text-fog">
          <Loader2 aria-hidden className="size-4 animate-spin" />
          {ar ? "جارٍ تحميل حقيبتك…" : "Loading your bag…"}
        </p>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center">
        <p className="eyebrow text-gold">{t("eyebrow")}</p>
        <h1 className="mt-3 font-display text-4xl text-ink">{t("title")}</h1>
        <p className="mt-3 text-sm text-espresso">{t("empty")}</p>
        <Button asChild className="mt-8">
          <Link href="/collection/best-sellers">{t("shopNow")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="checkout-surface mx-auto max-w-7xl px-5 py-10 md:px-8">
      <p className="eyebrow text-gold">{t("eyebrow")}</p>
      <h1 className="mt-2.5 font-display text-4xl text-ink md:text-5xl">{t("title")}</h1>
      <ol aria-label={ar ? "خطوات الدفع" : "Checkout steps"} className="checkout-progress">
        {steps.map((item,index)=><li key={item} aria-current={step===item?"step":undefined}><button type="button" disabled={placing||index>furthest} onClick={()=>navigateStep(item)}><span aria-hidden="true">{index+1}</span>{item==="contact"?(ar?"التواصل":"Contact"):item==="delivery"?(ar?"التوصيل":"Delivery"):(ar?"الدفع":"Payment")}</button></li>)}
      </ol>
      <p className="sr-only" role="status" aria-live="polite">{ar?`الخطوة ${stepIndex+1} من ٣`:`Step ${stepIndex+1} of 3`}</p>
      <CartStockNotice issues={stockIssues} loading={quoteLoading} />
      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)]">
        <div key={step} className="checkout-step-content min-w-0 space-y-5" data-step={step}>
          {step!=="contact"&&<section className="checkout-recap" aria-label={ar?"ملخص التواصل":"Contact summary"}><div><span>{ar?"التواصل":"Contact"}</span><strong>{name}</strong><p dir="ltr">{email} · {phone}</p></div><button type="button" disabled={placing} onClick={()=>navigateStep("contact")}>{ar?"تعديل":"Edit"}</button></section>}
          {step==="payment"&&<section className="checkout-recap" aria-label={ar?"ملخص التوصيل":"Delivery summary"}><div><span>{ar?"التوصيل":"Delivery"}</span><strong>{selectedAddress?addressSummary(selectedAddress):delivery?addressSummary(delivery):[address,city,emirate].join(", ")}</strong>{preferredTime&&<p>{ar?preferredTime.labelAr||preferredTime.label:preferredTime.label}</p>}{isGift&&<p>{ar?"طلب هدية":"Gift order"}</p>}</div><button type="button" disabled={placing} onClick={()=>navigateStep("delivery")}>{ar?"تعديل":"Edit"}</button></section>}
          <section hidden={step!=="contact"} className="checkout-panel checkout-contact-panel" aria-label={ar?"بيانات التواصل":"Contact details"}>
            <h2 ref={step==="contact"?stepTitle:undefined} tabIndex={-1}>{ar?"بيانات التواصل":"Contact details"}</h2>
            {addrReady&&!userId&&<Link href="/account/login?next=/checkout" className="mt-2 inline-block text-xs text-gold underline underline-offset-4">{t("loginTitle")}</Link>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <CheckoutField id="checkout-name" label={t("name")} required error={fieldError("name",t("name"))}><input required value={name} maxLength={120} onChange={e=>{if(name&&!e.target.value.trim())touchContact("name");setName(e.target.value);}} onBlur={()=>touchContact("name")} className={inputCls} autoComplete="name" {...contactProps("name",t("name"))}/></CheckoutField>
              <CheckoutField id="checkout-email" label={t("email")} required error={fieldError("email",t("email"))}><input required value={email} maxLength={254} onChange={e=>{if(email&&!e.target.value.trim())touchContact("email");setEmail(e.target.value);}} onBlur={()=>touchContact("email")} type="email" inputMode="email" dir="ltr" className={inputCls} autoComplete="email" {...contactProps("email",t("email"))}/></CheckoutField>
              <CheckoutField id="checkout-phone" label={t("phone")} required error={fieldError("phone",t("phone"))} className="sm:col-span-2"><div className="flex gap-2" dir="ltr"><select value={dial} onChange={e=>{phoneTouched.current=true;setDial(e.target.value);}} aria-label={ar?"رمز الاتصال الدولي":"Country calling code"} className="checkout-dial">{DIAL_CODES.map(d=><option key={`${d.code}-${d.country}`} value={d.code}>+{d.code}</option>)}</select><input required value={national} onChange={e=>{phoneTouched.current=true;const next=checkoutPhoneInput(e.target.value,dial);if(next.dial!==dial)setDial(next.dial);if(national&&!next.national)touchContact("phone");setNational(next.national);}} onBlur={()=>touchContact("phone")} inputMode="tel" type="tel" autoComplete="tel-national" className={`${inputCls} min-w-0 flex-1`} {...contactProps("phone",t("phone"))}/></div></CheckoutField>
            </div>
            {userId&&<label className="mt-4 flex items-start gap-2 text-xs text-fog"><input type="checkbox" checked={savePhone} onChange={e=>setSavePhone(e.target.checked)}/><span>{t("savePhone")}</span></label>}
          </section>
          <section hidden={step!=="delivery"} className="checkout-panel checkout-delivery-panel" aria-label={ar?"بيانات التوصيل":"Delivery details"}>
            <h2 ref={step==="delivery"?stepTitle:undefined} tabIndex={-1}>{ar?"بيانات التوصيل":"Delivery details"}</h2>
            <div className="mt-6">
              <h3 className="mb-3 text-sm font-semibold text-ink">{ar ? "عنوان التوصيل" : "Delivery address"}</h3>
              {supportedAddresses.length > 0 && (
                <fieldset className="mb-4 space-y-2">
                  <legend className="sr-only">{ar ? "العناوين المحفوظة" : "Saved addresses"}</legend>
                  {supportedAddresses.map(({ id, address }) => (
                    <label key={id} className="checkout-address-card" data-selected={selectedId === id}>
                      <input type="radio" name="delivery-address" checked={selectedId === id} onChange={() => setAddressChoice(id)} className="accent-gold" />
                      <MapPin aria-hidden className="size-4 shrink-0 text-gold" />
                      <span className="min-w-0">
                        <strong className="block text-xs text-ink">{address.label === "work" ? (ar ? "العمل" : "Work") : (ar ? "المنزل" : "Home")}</strong>
                        <span className="break-words text-espresso">{addressSummary(address)}</span>
                      </span>
                    </label>
                  ))}
                  <button type="button" onClick={() => setAddressChoice("new")} aria-pressed={selectedId === "new"}
                    className="checkout-new-address">
                    {ar ? "+ إضافة عنوان آخر" : "+ Add another address"}
                  </button>
                </fieldset>
              )}
              {!addrReady || !countriesReady ? (
                <p role="status" className="flex items-center gap-2 py-4 text-sm text-fog"><Loader2 className="size-4 animate-spin" />{ar ? "جارٍ تحميل العناوين…" : "Loading delivery options…"}</p>
              ) : selectedAddress || step !== "delivery" ? null : hasMap ? (
                <DeliveryAddress
                  locale={locale}
                  countries={countries}
                  initial={delivery}
                  submitted={deliverySubmitted}
                  onChange={(answer, isValid) => {
                    setDelivery(answer);
                    setDeliveryValid(isValid);
                  }}
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">{([["fallback-region",t("emirate"),emirate,setEmirate],["fallback-city",t("city"),city,setCity],["fallback-street",t("address"),address,setAddress]] as const).map(([id,label,value,set])=><CheckoutField key={id} id={id} label={label} required error={fallbackError(value,label)} className={id==="fallback-street"?"sm:col-span-2":""}><input id={id} value={value} maxLength={250} onChange={e=>set(e.target.value)} aria-invalid={!!fallbackError(value,label)} aria-describedby={fallbackError(value,label)?`${id}-error`:undefined} className={inputCls}/></CheckoutField>)}</div>
              )}
            </div>
            {!!deliveryWindows.length&&<fieldset className="checkout-time-preferences"><legend>{ar?"وقت التوصيل المفضل":"Preferred delivery time"}</legend><p>{ar?"هذا وقت مفضل؛ سنؤكد يوم التوصيل ومدى توفر الوقت.":"A preference for your delivery day. Our team will confirm the day and availability."}</p><div>{deliveryWindows.map(w=><label key={w.id} data-selected={deliveryTime===w.id}><input type="radio" name="delivery-time" value={w.id} checked={deliveryTime===w.id} onChange={()=>setDeliveryTime(w.id)}/>{ar?w.labelAr||w.label:w.label}</label>)}</div></fieldset>}
            {checkoutGifts&&<div className="checkout-gift-options"><label className="checkout-gift-toggle"><input type="checkbox" checked={isGift} onChange={e=>setIsGift(e.target.checked)}/>{ar?"هذا الطلب هدية":"This order is a gift"}</label><div className="checkout-gift-expansion" data-open={isGift} aria-hidden={!isGift}><div inert={!isGift}><><CheckoutField id="checkout-gift-message" label={ar?"رسالة الهدية (اختياري)":"Gift message (optional)"}><textarea id="checkout-gift-message" value={giftMessage} maxLength={240} onChange={e=>setGiftMessage(e.target.value)} rows={3} className={inputCls}/></CheckoutField><span className="checkout-gift-count">{giftMessage.length}/240</span><label className="checkout-gift-toggle"><input type="checkbox" checked={hideGiftPrices} onChange={e=>setHideGiftPrices(e.target.checked)}/>{ar?"عدم إرفاق الأسعار داخل الطرد":"Hide prices in the parcel"}</label><p>{ar?"سيظل إيصال المشتري يتضمن الإجمالي. لا تتم إضافة رسوم تغليف.":"Your buyer receipt will still show totals. No gift-wrapping fee is added."}</p></></div></div></div>}
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("notes")} aria-label={t("notes")} rows={2} className={`${inputCls} mt-4`} />
          </section>

          {/* Payment first, then available offers and referral codes. */}
          {step === "payment" && <>
          <header className="checkout-step-heading"><p>{ar?"الخطوة ٣ من ٣":"Step 3 of 3"}</p><h2 ref={stepTitle} tabIndex={-1} className="scroll-mt-32">{ar?"الدفع":"Payment"}</h2><span>{ar?"اختر طريقة الدفع، ثم أضف عرضاً إلى طلبك.":"Choose how to pay, then add an offer to your order."}</span></header>
          <CheckoutPaymentMethods ar={ar} selected={method} choose={choice => { setMethod(choice); setOrderError(""); }} disabled={placing} describe={describePayment} sandbox={sandbox} loading={methods===null}
            selectedContent={sdk && method === "card" ? <>
              {!hosted && quote && !quoteLoading && paymentReady && <>
                <p className="checkout-card-intro">{ar ? "أدخل بيانات بطاقتك بأمان أدناه." : "Enter your card details securely below."}</p>
                <TapPaymentFields key={`${method}-${paymentFieldsVersion}`} ref={cardFields} config={sdk} method="card" total={quote.total}
                  locale={locale} name={name} email={email} phone={phone} disabled={placing || !valid}
                  onAppleToken={async () => {}} onStatus={status => setFieldStatus({ method: "card", status })} />
              </>}
              {fieldStatus?.method === "card" && fieldStatus.status === "unavailable" && !hosted && <div className="checkout-card-recovery">
                <Button type="button" variant="outline" disabled={placing} onClick={() => { setFieldStatus({ method: "card", status: "loading" }); setPaymentFieldsVersion(value => value + 1); }}>
                  {ar ? "إعادة تحميل الدفع الآمن" : "Retry secure payment"}
                </Button>
                <button type="button" disabled={placing} onClick={() => setHostedMethod("card")}>
                  {ar ? "استخدام صفحة Tap الآمنة بدلاً من ذلك" : "Use Tap’s secure payment page instead"}
                </button>
              </div>}
              {hosted && <p className="text-xs leading-6 text-fog">{ar ? "ستنتقل إلى Tap لإتمام الدفع الآمن." : "You’ll continue to Tap to enter your payment details securely."}</p>}
            </> : undefined} />
          <section ref={offersRef} className="checkout-panel checkout-offers" aria-label={t("offersTitle")}>
            <CheckoutOffers locale={locale} offers={offers} loading={offersLoading} failed={offersFailed} retry={()=>setOffersAttempt(n=>n+1)} subtotal={quote?.subtotal??0} applied={couponState==="ok"?appliedCoupon:""} discount={Math.max(0,(quote?.discount??0)-(quote?.referralDiscount??0))} code={coupon} changeCode={onCouponInput} apply={applyCoupon} quickApply={quickApply} remove={removeCoupon} pending={couponState==="checking"||placing} error={couponState==="bad"||couponState==="min"?couponReason():""} loginRequired={couponError==="coupon:login"}/>
            <div className="checkout-referral">
              <button
                type="button"
                onClick={() => setReferralOpen((v) => !v)}
                aria-expanded={referralOpen}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-fog">
                  {t("referralQ")}
                </span>
                <ChevronDown className={cn("size-4 text-gold transition-transform duration-300", referralOpen && "rotate-180")} />
              </button>
              <div
                className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ gridTemplateRows: referralOpen ? "1fr" : "0fr" }}
                inert={!referralOpen}
                aria-hidden={!referralOpen}
              >
                <div className="overflow-hidden">
                  <div className="pt-4">
                    {appliedReferral && referralState === "ok" ? (
                      <div className="checkout-referral-applied">
                        <span className="min-w-0 flex-1">
                          <span className="block font-mono text-base font-bold tracking-[0.12em] text-ink">
                            {appliedReferral}
                          </span>
                          <span className="mt-0.5 block text-[12px] font-semibold uppercase tracking-[0.14em] text-[#1e7a46]">
                            {t("referralOk")}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={removeReferral}
                          aria-label={t("couponRemove")}
                          className="offer-reveal"
                        >
                          <X className="size-3.5" /> {t("couponRemove")}
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="flex gap-2">
                          <Input
                            value={referral}
                            onChange={(e) => onReferralInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                applyReferral();
                              }
                            }}
                            placeholder="XXXX"
                            aria-label={t("referralPh")}
                            dir="ltr"
                            className="font-mono uppercase"
                          />
                          <Button variant="outline" onClick={applyReferral} disabled={referralState === "checking" || !referral.trim()} className="shrink-0">
                            {referralState === "checking" ? <Loader2 className="size-4 animate-spin" /> : t("apply")}
                          </Button>
                        </div>
                        {referralState === "checking" && <p className="mt-2 animate-pulse text-[12px] font-semibold uppercase tracking-[0.14em] text-fog">{t("couponChecking")}</p>}
                        {referralState === "bad" && <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#9c2b2e]">{referralReason()}</p>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
          </>}
        </div>

        {/* Summary */}
        <aside className="flex min-w-0 flex-col gap-3 border border-ink/10 bg-white p-5 [scrollbar-color:#aa9167_transparent] [scrollbar-width:thin] lg:[@media(min-height:560px)]:sticky lg:[@media(min-height:560px)]:top-24 lg:[@media(min-height:560px)]:h-[min(37rem,calc(100dvh-7rem))] lg:[@media(min-height:560px)]:overflow-y-auto" aria-labelledby="checkout-summary">
          <h2 id="checkout-summary" className="font-display text-xl text-ink">{ar ? "ملخص الطلب" : "Order summary"}</h2>
          <CheckoutItems label={ar ? "المنتجات" : "Order items"}>
            {lines.map((l) => {
              const m = cartVariantMeta(meta[l.productSlug],l.variantId);
              return (
                <li key={`${l.productSlug}-${l.variantId ?? ""}`} className="flex items-center gap-3 py-3 text-sm">
                  <span className="min-w-0 flex-1 break-words text-ink">
                    {m ? m.title : l.productSlug} <span className="text-fog">× {l.qty}</span>
                  </span>
                  <span className="shrink-0 text-espresso">{m ? formatAED(m.price * l.qty) : "…"}</span>
                </li>
              );
            })}
            <SelectedSampleRows/>
          </CheckoutItems>
          <div className="shrink-0 border-t border-ink/10 pt-3"><EditSamples/></div>
          <dl className="shrink-0 space-y-1.5 border-t border-ink/10 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-fog">{ar ? "المجموع الفرعي" : "Subtotal"}</dt>
              <dd className="font-medium text-ink">{quote ? formatAED(quote.subtotal) : "…"}</dd>
            </div>
            {quote && quote.discount > quote.referralDiscount && <div className="flex justify-between text-[#1e7a46]"><dt>{t("discount")}{quote.couponCode ? ` · ${quote.couponCode}` : ""}</dt><dd>−{formatAED(quote.discount-quote.referralDiscount)}</dd></div>}
            {quote && quote.referralDiscount > 0 && <div className="flex justify-between text-[#1e7a46]"><dt>{t("referralDiscount")}</dt><dd>−{formatAED(quote.referralDiscount)}</dd></div>}
            <div className="flex justify-between">
              <dt className="text-fog">{ar ? "الشحن" : "Shipping"}</dt>
              <dd className="font-medium text-ink">{quote ? (quote.shipping === 0 ? (ar ? "مجاني" : "Complimentary") : formatAED(quote.shipping)) : "…"}</dd>
            </div>
            {quote?.giftTitle && (
              <div className="flex justify-between text-gold">
                <dt>{ar ? "هدية" : "Gift"}</dt>
                <dd className="text-end">{quote.giftTitle}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-ink/10 pt-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-ink">{ar ? "الإجمالي" : "Total"}</dt>
              <dd className="font-display text-xl text-ink">{quote ? formatAED(quote.total) : "…"}</dd>
            </div>
          </dl>
          <div className="mt-auto shrink-0">
            {orderError && <p role="alert" className="mb-2 text-xs font-semibold text-[#9c2b2e]">{orderError}</p>}
            {quote && quote.subtotal < (quote.minimumOrderValue??0) && <p role="alert" className="mb-3">{ar?"الحد الأدنى للطلب":"Minimum order"}: {formatAED(quote.minimumOrderValue??0)}</p>}
            {quoteFailure && <p role="alert" className="mb-2 text-xs text-[#9c2b2e]">{quoteFailure} <button type="button" className="underline" onClick={() => setQuoteAttempt(n => n + 1)}>{ar ? "إعادة المحاولة" : "Retry pricing"}</button></p>}
            {step === "payment" && sdk && method === "card" && !hosted && !fieldsReady && <p role="status" className="mb-2 text-xs leading-5 text-espresso">
              {cardUnavailable
                ? (ar ? "تعذر تحميل نموذج البطاقة الآمن. أعد المحاولة أو اختر طريقة دفع أخرى." : "The secure card form couldn’t load. Retry the form or choose another payment method.")
                : fieldStatus?.method === method && fieldStatus.status === "invalid"
                  ? (ar ? "أكمل بيانات البطاقة في نموذج الدفع لتفعيل زر الدفع." : "Complete your card details in the payment form to enable Pay.")
                  : (ar ? "جارٍ تحميل نموذج البطاقة الآمن…" : "Loading the secure card form…")}
            </p>}
            {step !== "payment" ? (
              <Button className="w-full" size="lg" disabled={placing||stockIssues.length>0} onClick={()=>navigateStep(step==="contact"?"delivery":"payment")}>
                {step==="contact"?(ar?"المتابعة إلى التوصيل":"Continue to delivery"):(ar?"المتابعة إلى الدفع":"Continue to payment")}
              </Button>
            ) : (
            <StockCheckoutGuard issues={stockIssues}>
              {sdk && !hosted && method === "apple_pay" && quote && !quoteLoading ? (
                <div><TapPaymentFields key={`apple-pay-${paymentFieldsVersion}`} ref={cardFields} config={sdk} method="apple_pay" total={quote.total}
                  locale={locale} name={name} email={email} phone={phone} disabled={placing || !valid || !paymentReady}
                  onAppleToken={async token => { if (!await handlePlaceOrder(token)) throw new Error("Apple Pay charge was not accepted"); }} onStatus={status => setFieldStatus({ method: "apple_pay", status })} />
                  {fieldStatus?.method === "apple_pay" && fieldStatus.status === "unavailable" && <Button type="button" variant="outline" className="mt-2 w-full" disabled={placing} onClick={() => { setFieldStatus({ method: "apple_pay", status: "loading" }); setPaymentFieldsVersion(value => value + 1); }}>{ar ? "إعادة المحاولة" : "Retry Apple Pay"}</Button>}
                </div>
              ) : <Button data-ios-haptic="on" className="w-full" size="lg" data-haptic="none" disabled={!valid || !paymentReady || !fieldsReady || placing} onClick={() => void handlePlaceOrder(undefined, hosted)}>
                {hosted ? (ar ? "المتابعة إلى الدفع الآمن" : "Continue to secure payment") : method === "cod"
                  ? (placing ? t("placing") : t("placeOrder"))
                  : (placing ? (ar ? "جارٍ فتح صفحة الدفع…" : "Opening secure payment…")
                    : (ar ? `${sandbox ? "اختبار دفع" : "ادفع"} ${formatAED(quote?.total ?? 0)}` : `${sandbox ? "Test payment" : "Pay"} ${formatAED(quote?.total ?? 0)}`))}
              </Button>}
            </StockCheckoutGuard>
            )}
            {step !== "payment" ? (
              <Link className="mt-2 block text-center text-xs text-espresso underline underline-offset-4" href="/cart">{ar ? "تعديل الحقيبة" : "Edit bag"}</Link>
            ) : (
              <button type="button" disabled={placing} onClick={() => goToStep("delivery")} className="mt-2 block w-full cursor-pointer text-center text-xs text-espresso underline underline-offset-4 disabled:opacity-50">{ar ? "تعديل عنوان التوصيل" : "Edit delivery details"}</button>
            )}
            <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-fog">
              <input type="checkbox" checked={whatsappOptIn} onChange={e => setWhatsappOptIn(e.target.checked)} className="mt-0.5 accent-gold" />
              {ar ? "إرسال تحديثات هذا الطلب عبر واتساب." : "Send order updates via WhatsApp."}
            </label>
            <div className="[&_p]:mt-1 [&_p]:text-[11px] [&_p]:text-fog"><LegalLinks context="checkout" /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
