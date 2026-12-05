import { privateViewer, ownsPrivateOrder } from "@/lib/private-access";
import {contactIssues,checkoutFieldMessage} from "@/lib/checkout-validation";
import {readCheckoutPreferences} from "@/lib/checkout-delivery-options";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import { CHECKOUT_TERMS_VERSION } from "@/lib/checkout-terms";
import { processTelegramQueue } from "@/lib/telegram";
import { whatsappPhone } from "@/lib/whatsapp-shared";
import { getOrderAccessPath, rememberOrderAccess } from "@/lib/order-access";
import { refreshCheckoutStock, saveCheckoutCustomer, type CheckoutProfileInput } from "@/lib/checkout-effects";
import { findCheckoutAttempt, startCheckoutPayment, continueCheckoutPayment, checkoutPaymentProof } from "@/lib/checkout-tap";
import { isTapMethod, paymentRestriction, tapPhone, TAP_MERCHANT_MISMATCH } from "@/lib/checkout-payment";
import { tapConfig } from "@/lib/tap";
import { recordPurchase } from "@/lib/analytics/server";
import { after, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/service";
import { quoteBag, type BagLine } from "@/lib/pricing";

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site" || (req.headers.get("origin") && req.headers.get("origin") !== new URL(req.url).origin)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (Number(req.headers.get("content-length")) > 64000) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  try {
    const body = (await req.json()) as CheckoutProfileInput & {
      checkout_terms_version?: string;
      customer_name?: string;
      phone?: string;
      email?: string;
      address?: string;
      notes?: string;
      items?: BagLine[];
      sample_ids?: string[];
      coupon_code?: string;
      referral_code?: string;
      user_id?: string;
      country_code?: string;
      whatsapp_opt_in?: boolean;
      payment_method?: string;
      payment_attempt?: unknown;
      expected_total?: number;
      locale?: string;
      payment_token?: unknown;
      payment_ui?: unknown;
      delivery_time_window?: string;
      is_gift?: boolean;
      gift_message?: string;
      gift_hide_prices?: boolean;
    };
    if (body.checkout_terms_version !== CHECKOUT_TERMS_VERSION) {
      return NextResponse.json({ error: "terms:stale" }, { status: 409 });
    }
    const method = body.payment_method === undefined ? "cod" : body.payment_method;
    if (method !== "cod" && !isTapMethod(method)) {
      return NextResponse.json({ error: "payment:unavailable" }, { status: 400 });
    }
    const payment = method === "cod" ? null : tapConfig(new URL(req.url).origin);
    const proof = method === "cod" ? null : checkoutPaymentProof(body.payment_attempt);
    if (method !== "cod") {
      if (!payment || req.headers.get("origin") !== payment.origin || !proof) {
        return NextResponse.json({ error: "payment:unavailable" }, { status: 400 });
      }
      const existing = await findCheckoutAttempt(proof);
      if (existing) {
        const viewer = await privateViewer();
        if (!viewer) return NextResponse.json({ error: "login" }, { status: 401 });
        if (!ownsPrivateOrder(viewer, existing.order_data)) return NextResponse.json({ error: "payment:unavailable" }, { status: 404 });
        if (Boolean(existing.sandbox_staff_id)) {
          return NextResponse.json({ error: "payment:unavailable" }, { status: 403 });
        }
        return NextResponse.json(await continueCheckoutPayment(existing, payment));
      }
      // Recovery uses the already-bound charge or the original private token.
      // A fresh token is required only when starting a new embedded payment.
      if (payment.live && body.payment_ui !== "hosted" && (method === "card" || method === "apple_pay") &&
          (typeof body.payment_token !== "string" || !/^tok_[a-zA-Z0-9_-]{1,150}$/.test(body.payment_token))) {
        return NextResponse.json({ error: "payment:token" }, { status: 400 });
      }
    }
    const name = typeof body.customer_name==="string"?body.customer_name.trim():"";
    const phone = typeof body.phone==="string"?body.phone.trim():"";
    const email = typeof body.email==="string"?body.email.trim():"";
    const address = typeof body.address==="string"?body.address.trim():"";
    const items = Array.isArray(body.items) ? body.items : [];
    if (!name || !phone || !address)
      return NextResponse.json({ error: "Name, phone and address are required." }, { status: 400 });
    const issues=contactIssues({name,email,phone});
    if(Object.values(issues).some(Boolean))return NextResponse.json({error:"Please check your contact details.",fields:Object.fromEntries(Object.entries(issues).filter(([,value])=>value).map(([key,value])=>[key,checkoutFieldMessage(value,key)]))},{status:400});
    for(const key of ["address_line","address_building","address_flat"] as const){const value=body[key];if(value!==undefined&&(typeof value!=="string"||value.length>(key==="address_flat"?120:250)))return NextResponse.json({error:"Invalid delivery address."},{status:400});}
    if (!items.length || items.length > 50)
      return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
    for (const it of items) {
      if (!it.slug || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20)
        return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    }

    if (body.whatsapp_opt_in === true && !whatsappPhone(phone, (body.country_code ?? "").toUpperCase())) return NextResponse.json({error:"Enter an international WhatsApp number including the country code."},{status:400});
    const admin = createAdminClient();
    // Identity is server-authoritative: the session decides the owner.
    // A client-supplied user_id that disagrees with the session is
    // ignored (it would otherwise let anyone bind orders — and personal
    // coupons — to somebody else's account).
    let sessionUserId: string | null = null;
    let sessionEmail: string | null = null;
    try {
      const supabase = await createClient();
      const {
        data: { user: sessionUser },
      } = await supabase.auth.getUser();
      sessionUserId = sessionUser?.id ?? null;
      sessionEmail = sessionUser?.email ?? null;
    } catch {
      /* no session — guest checkout */
    }
    const ownerId = sessionUserId;
    if(body.coupon_code && !ownerId)throw new Error("coupon:login");
    // Delivery zone guard: the country must be active in the admin list
    // (the map already enforces this; the server has the final word).
    const countryCode = (body.country_code ?? "").trim().toUpperCase();
    if (countryCode) {
      const { data: zone } = await admin
        .from("delivery_countries")
        .select("id")
        .eq("code", countryCode)
        .eq("active", true)
        .single();
      if (!zone) throw new Error("delivery:unsupported");
    }
    if(body.sample_ids && (!Array.isArray(body.sample_ids)||body.sample_ids.length>50||body.sample_ids.some(id=>typeof id!=="string"||! /^[0-9a-f-]{36}$/i.test(id))))throw new Error("Invalid sample selection.");
    const { priced, quote } = await quoteBag({
      lines: items,
      email: email || sessionEmail || "",
      couponCode: body.coupon_code,
      referralCode: body.referral_code,
      userId: ownerId ?? undefined,
    });

    if (quote.subtotal < (quote.minimumOrderValue ?? 0)) return NextResponse.json({ error: `Minimum order value is AED ${quote.minimumOrderValue}.` }, {status:400});

    const storefront=await getStorefrontSettings();
    const preferences=readCheckoutPreferences(body,storefront.deliveryTimeWindows,storefront.features.checkoutGifts);
    // Older JSON-based commit functions silently discard unknown columns. Require the
    // complete migration before accepting a new order with delivery/gift preferences.
    const {data:flowReady,error:flowError}=await admin.rpc("checkout_flow_ready");
    if(flowError||flowReady!==true)return NextResponse.json({error:"checkout:updating"},{status:503});
    const orderData = {
      ...preferences,
      address_line: body.address_line?.trim()||null,
      address_building: body.address_building?.trim()||null,
      address_flat: body.address_flat?.trim()||null,
      ...(body.sample_ids?.length ? {sample_ids:body.sample_ids} : {}),
      checkout_terms_version: CHECKOUT_TERMS_VERSION,
      customer_name: name,
      phone,
      email: email || sessionEmail || null,
      address,
      city: (body.city ?? "Dubai").trim() || "Dubai",
      emirate: (body.emirate ?? "Dubai").trim() || "Dubai",
      notes: (body.notes ?? "").trim() || null,
      subtotal: quote.subtotal,
      shipping: quote.shipping,
      discount: quote.discount,
      total: quote.total,
      coupon_code: quote.couponCode || "",
      referral_code: quote.referralCode || "",
      user_id: ownerId,
      country_code: countryCode,
      state_name: (body.state ?? "").trim(),
      postcode: countryCode==="AE"?"":(body.postcode ?? "").trim(),
      address_label: (body.address_label ?? "").trim(),
      delivery_lat: typeof body.lat === "number" ? body.lat : null,
      delivery_lng: typeof body.lng === "number" ? body.lng : null,
      ...(body.whatsapp_opt_in === true ? {whatsapp_opt_in:true} : {}),
      payment_method: method === "apple_pay" ? "wallet" : method,
    };
    const orderLines: typeof priced = quote.giftTitle
      ? [...priced, { slug: "gift", title: `Gift — ${quote.giftTitle}`, qty: 1, unit: 0 }]
      : priced;

    if (isTapMethod(method) && payment && proof) {
      if (body.expected_total !== quote.total) {
        return NextResponse.json({ error: "checkout:price" }, { status: 409 });
      }
      const restriction = paymentRestriction(method, payment.methods[method], quote.total, countryCode, phone);
      if (restriction || !tapPhone(phone)) {
        return NextResponse.json({ error: `payment:${restriction ?? "mobile"}` }, { status: 400 });
      }
      return NextResponse.json(await startCheckoutPayment(req, payment, proof, method, orderData, orderLines, {
        address_line: body.address_line, address_building: body.address_building, address_flat: body.address_flat, postcode: body.postcode, save_phone: body.save_phone,
      }, body.locale === "ar" ? "ar" : "en", payment.live && body.payment_ui !== "hosted" && (method === "card" || method === "apple_pay") && typeof body.payment_token === "string" ? body.payment_token : undefined, body.payment_ui === "hosted"));
    }

    const committed = await admin.rpc("storefront_checkout_commit", {
      p_order: orderData,
      p_lines: orderLines,
    });
    const order = committed.data as { id: string; order_no: string } | null;
    if (committed.error?.code === "PGRST202") return NextResponse.json({error:"Checkout is temporarily unavailable. Please contact us."},{status:503});
    if (committed.error) {
      throw new Error(committed.error.message);
    }
    if (!order) throw new Error("order insert failed");
    const orderId = order.id;
    after(() => recordPurchase(req, orderId, quote.total, priced.map(l => ({ product_id: l.slug, product_name: l.title, price: l.unit, quantity: l.qty })), ownerId));
    after(() => refreshCheckoutStock(priced.map(l => l.slug)));
    const { data: sampleRows } = body.sample_ids?.length
      ? await admin.from("order_items").select("title,qty,unit_price").eq("order_id", orderId).eq("product_slug", "sample")
      : { data: [] };
    const sampleLines = (sampleRows ?? []).map(s => ({ title: s.title, qty: s.qty, unit: 0, slug: "sample" }));
    await saveCheckoutCustomer(admin, orderId, orderData, body);

    // Customer communication starts when staff confirm the order.
    const orderPath=await getOrderAccessPath(admin,orderId).catch(()=>null);
    if(orderPath)await rememberOrderAccess(orderPath.split("/").at(-1)!).catch(()=>{});
    after(async()=>{try{await processTelegramQueue();}catch{/* Staff alerts remain queued for the scheduled worker. */}});
    return NextResponse.json({
      order_no: (order as { order_no: string }).order_no,
      order_url: orderPath,
      total: quote.total,
      shipping: quote.shipping,
      discount: quote.discount,
      items: [...priced.map(l => ({ title: l.title, qty: l.qty, unit: l.unit, slug: l.slug })),...sampleLines],
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Checkout failed";
    if (msg === TAP_MERCHANT_MISMATCH) return NextResponse.json({ error: msg }, { status: 409 });
    const status = msg === "checkout:price" ? 409 : /stock|invalid|empty|required|unknown|coupon|referral|min|delivery|unavailable/i.test(msg) ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
