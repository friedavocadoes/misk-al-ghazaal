"use client";
import {Check,Loader2,Ticket,X} from "lucide-react";
import {Link} from "@/i18n/navigation";
import {useTranslations} from "next-intl";
import {describeCoupon} from "@/lib/coupon-text";
import {formatAED} from "@/lib/utils";
import {CouponIcon} from "@/components/ui/coupon-icons";
import {Sk} from "@/components/ui/skeleton";
import type {Coupon} from "@/lib/types";
import type {Locale} from "@/i18n/routing";
export function CheckoutOffers({locale,offers,loading,failed,retry,subtotal,applied,discount,code,changeCode,apply,quickApply,remove,pending,error,loginRequired}:{
 locale:Locale;offers:Coupon[];loading:boolean;failed:boolean;retry:()=>void;subtotal:number;applied:string;discount:number;code:string;changeCode:(code:string)=>void;apply:()=>void;quickApply:(code:string)=>void;remove:()=>void;pending:boolean;error:string;loginRequired:boolean;
}){
 const ar=locale==="ar",t=useTranslations("Checkout");
 const showSuccess=!!applied&&!pending&&!error&&code.trim().toUpperCase()===applied.toUpperCase();
 return <>
  <header className="checkout-section-heading"><span className="checkout-section-icon"><Ticket size={20}/></span><div><h3>{ar?"عروض لطلبك":"Offers for your order"}</h3><p>{ar?"اختر عرضاً أو أدخل رمزك أدناه.":"Choose an offer or enter your code below."}</p></div></header>
  <div aria-live="polite" className="checkout-offer-feedback">
   {applied&&<div className="checkout-applied-offer"><Check size={18}/><div><strong dir="ltr">{applied}</strong><span>{discount>0?`${ar?"وفّرت":"You saved"} ${formatAED(discount)}`:t("couponOk")}</span></div><button type="button" onClick={remove} disabled={pending} aria-label={t("couponRemove")}><X size={17}/></button></div>}
   {pending&&<p role="status"><Loader2 size={16} className="animate-spin"/>{t("couponChecking")}</p>}
  </div>
  {loading?<div className="checkout-offer-loading" aria-label={ar?"جارٍ تحميل العروض":"Loading offers"}><Sk className="h-28"/><Sk className="h-28"/></div>:failed?<p className="checkout-offers-empty" role="status">{ar?"تعذر تحميل العروض الآن.":"Offers couldn’t load just now."} <button type="button" onClick={retry}>{ar?"حاول مجدداً":"Try again"}</button></p>:offers.length?<ul className="checkout-offer-list" aria-label={ar?"العروض المتاحة":"Available offers"}>
   {offers.map(offer=>{const {headline,terms}=describeCoupon(offer,locale);const selected=applied===offer.code;const missing=Math.max(0,offer.minSubtotal-subtotal);return <li key={offer.id} className="checkout-offer-card" data-selected={selected} data-ineligible={missing>0}>
    <div className="checkout-offer-top"><span className="checkout-offer-symbol"><CouponIcon icon={offer.icon} className="size-5"/></span><div className="checkout-offer-copy"><strong>{headline}</strong><span dir="ltr">{offer.code}</span></div><button type="button" className="checkout-offer-apply" aria-label={`${selected?t("couponOk"):t("apply")} ${offer.code}`} disabled={pending||selected||missing>0} onClick={()=>quickApply(offer.code)}>{selected?<><Check size={15}/>{ar?"مطبّق":"Applied"}</>:t("apply")}</button></div>
    {missing>0&&<p className="checkout-offer-minimum">{ar?`أضف ${formatAED(missing)} لتفعيل العرض`:`Add ${formatAED(missing)} more to use this offer`}</p>}
    <details className="checkout-offer-terms"><summary>{ar?"تفاصيل العرض":"Offer details"}</summary><ul>{terms.map(term=><li key={term}>{term}</li>)}</ul></details>
   </li>;})}
  </ul>:<p className="checkout-offers-empty">{ar?"لا توجد عروض عامة حالياً. يمكنك إدخال رمزك أدناه.":"No public offers at the moment. If you have a code, add it below."}</p>}
  <div className="checkout-code-entry"><label htmlFor="coupon-input">{ar?"هل لديك رمز آخر؟":"Have a coupon code?"}</label><div className="checkout-code-row"><input id="coupon-input" dir="ltr" value={code} onChange={event=>changeCode(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();if(code.trim()&&!pending)apply();}}} placeholder={ar?"أدخل الرمز":"Enter your code"} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!error} aria-describedby={error?"checkout-coupon-error":showSuccess?"checkout-coupon-success":undefined}/><button type="button" className="checkout-code-apply" onClick={apply} disabled={pending||!code.trim()}>{pending?<Loader2 size={17} className="animate-spin"/>:t("apply")}</button></div>
   {showSuccess&&<p id="checkout-coupon-success" className="checkout-code-success"><Check size={15}/>{t("couponOk")}</p>}
   {error&&<p id="checkout-coupon-error" role="alert" className="checkout-offer-error">{error}{loginRequired&&<> <Link href="/account/login?next=/checkout">{ar?"تسجيل الدخول":"Sign in"}</Link></>}</p>}
  </div>
 </>;
}
