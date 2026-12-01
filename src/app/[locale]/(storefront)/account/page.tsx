import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import NextLink from "next/link";
import { Camera, ChevronDown, ChevronRight, Gift, Heart, KeyRound, LayoutDashboard, LifeBuoy, Mail, MapPin, Package, Star, Ticket, UserRound } from "lucide-react";
import { AuthTabs } from "@/components/blocks/AuthTabs";
import { CopyCode } from "@/components/ui/copy-code";
import { AvatarUploader } from "@/components/blocks/AvatarUploader";
import { ShopperAvatar } from "@/components/ui/avatar";
import { ShopperSignOut } from "@/components/blocks/ShopperSignOut";
import { avatarOf, displayName, providerOf } from "@/lib/shopper-identity";
import { requireShopper } from "@/lib/shopper";
import { toLocale } from "@/lib/i18n";

export default async function AccountPage(
  props: PageProps<"/[locale]/account">,
) {
  const { locale: raw } = await props.params;
  const locale = toLocale(raw);
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Account" });

  const session = await requireShopper();

  // Guest: straight to the form — login + register live as tabs.
  if (!session) {
    return (
      <div className="mx-auto max-w-md px-5 py-16">
        <p className="eyebrow text-center text-gold">{t("eyebrow")}</p>
        <h1 className="mt-3 text-center font-display text-4xl text-ink">
          {t("title")}
        </h1>
        <p className="mt-3 text-center text-sm text-espresso">
          {t("referralHint")}
        </p>
        <div className="mt-8">
          <Suspense>
            <AuthTabs defaultTab="login" />
          </Suspense>
        </div>
      </div>
    );
  }

  const { supabase, user } = session;
  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "referral_code, referral_uses, avatar_url, role, full_name, phone, promo_opt_in, order_updates_opt_in",
    )
    .eq("id", user.id)
    .single();

  const code =
    (profile as { referral_code?: string } | null)?.referral_code ?? "";
  const uses =
    (profile as { referral_uses?: number } | null)?.referral_uses ?? 0;
  const storedName =
    (profile as { full_name?: string | null } | null)?.full_name ?? "";
  const storedPhone =
    (profile as { phone?: string | null } | null)?.phone ?? "";
  const promoOn =
    (profile as { promo_opt_in?: boolean | null } | null)?.promo_opt_in !==
    false;
  const orderMailOn =
    (profile as { order_updates_opt_in?: boolean | null } | null)
      ?.order_updates_opt_in !== false;
  const name = storedName || displayName(user);
  const avatar = avatarOf(
    user,
    profile as { avatar_url?: string | null } | null,
  );
  const provider = providerOf(user);
  const staff = ["super_admin", "orders"].includes(
    (profile as { role?: string } | null)?.role ?? "",
  );

  const ar = locale === "ar";
  const actions = [
    { href: "/account/orders", icon: Package, label: t("ordersTitle"), description: ar ? "تتبع شحناتك واعرض الطلبات السابقة" : "Track shipments and view past purchases" },
    { href: "/account/addresses", icon: MapPin, label: ar ? "العناوين المحفوظة" : "Saved addresses", description: ar ? "إدارة عناوين التوصيل" : "Manage your delivery addresses" },
    { href: "/account/wishlist", icon: Heart, label: t("wishlistTitle"), description: ar ? "العطور التي حفظتها" : "Revisit the fragrances you saved" },
    { href: "/account/coupons", icon: Ticket, label: t("rewardsTitle"), description: ar ? "قسائمك ومكافآتك" : "See your coupons and rewards" },
    { href: "/account/ratings", icon: Star, label: ar ? "تقييماتي ومراجعاتي" : "My ratings & reviews", description: ar ? "عرض تقييماتك ومراجعاتك" : "View the feedback you’ve shared" },
    { href: "/account/settings", icon: UserRound, label: ar ? "البيانات الشخصية" : "Personal details", description: ar ? "حدّث اسمك ورقم هاتفك" : "Update your name and phone number" },
    { href: "/account/notifications", icon: Mail, label: ar ? "تفضيلات البريد" : "Email preferences", description: ar
      ? `الطلبات ${orderMailOn ? "مفعّلة" : "متوقفة"} · العروض ${promoOn ? "مفعّلة" : "متوقفة"}`
      : `Orders ${orderMailOn ? "on" : "off"} · Offers ${promoOn ? "on" : "off"}` },
    ...(provider === "email" ? [{ href: "/account/password", icon: KeyRound, label: t("changePassword"), description: ar ? "إدارة كلمة مرور حسابك" : "Manage your account password" }] : []),
  ];
  const row = "account-action";
  const icon = "account-action-icon";
  const arrow = <ChevronRight aria-hidden className="account-action-arrow rtl:rotate-180" />;

  return (
    <section className="account-overview">
      <header className="account-identity">
        <div className="account-identity-top"><p className="eyebrow text-gold">{t("title")}</p><ShopperSignOut className="account-signout" /></div>
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:gap-7 sm:text-start">
          <ShopperAvatar url={avatar} name={name} className="account-avatar shrink-0" />
          <div className="min-w-0">
            <h1 className="account-display-name">{name || t("welcome")}</h1>
            {user.email && <p className="mt-2 break-all text-sm text-espresso"><bdi>{user.email}</bdi></p>}
            {storedPhone && <p className="mt-1 text-sm text-fog"><bdi>{storedPhone}</bdi></p>}
          </div>
        </div>
      </header>

      <nav aria-label={ar ? "خيارات الحساب" : "Account options"} className="account-action-grid">
        <div className="account-action-items">
          {actions.map(({ href, icon: Icon, label, description }) => (
            <Link key={href} href={href} className={row}>
              <span className={icon}><Icon aria-hidden className="size-[18px]" strokeWidth={1.5} /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink">{label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-fog">{description}</span>
              </span>
              {arrow}
            </Link>
          ))}
          <AvatarUploader userId={user.id} name={name} initial={avatar} className={`${row} cursor-pointer`}>
            <span className={icon}><Camera aria-hidden className="size-[18px]" strokeWidth={1.5} /></span>
            <span className="text-sm font-semibold text-ink">{t("avatarUpload")}</span>
            {arrow}
          </AvatarUploader>
          <a href="mailto:support@miskalghazaalperfumes.com" className={`${row}${!staff && actions.length % 2 ? " sm:col-span-2" : ""}`}>
            <span className={icon}><LifeBuoy aria-hidden className="size-[18px]" strokeWidth={1.5} /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-ink">{ar ? "الشكاوى والدعم" : "Complaints & support"}</span>
              <span className="mt-1 block text-xs text-fog">{ar ? "راسل فريقنا" : "Email our team"}</span>
            </span>
            {arrow}
          </a>
          {staff && (
            <NextLink href="/admin" className={`${row}${actions.length % 2 === 0 ? " sm:col-span-2" : ""}`}>
              <span className={icon}><LayoutDashboard aria-hidden className="size-[18px]" strokeWidth={1.5} /></span>
              <span className="text-sm font-semibold text-ink">{ar ? "لوحة الإدارة" : "Open admin panel"}</span>
              {arrow}
            </NextLink>
          )}
          <details className="group/referral account-referral sm:col-span-2">
            <summary className={`${row} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              <span className={icon}><Gift aria-hidden className="size-[18px]" strokeWidth={1.5} /></span>
              <span className="text-sm font-semibold text-ink">{t("referralTitle")}</span>
              <ChevronDown aria-hidden className="ms-auto size-4 text-gold transition-transform group-open/referral:rotate-180" />
            </summary>
            <div className="border-t border-ink/10 px-5 py-4">
              <p className="text-sm leading-relaxed text-espresso">{t("referralText")}</p>
              {code && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span dir="ltr" className="border border-gold/40 bg-gold-wash/40 px-3 py-2 font-mono text-sm tracking-widest text-ink">{code}</span>
                  <CopyCode code={code} label={t("copyCode")} copied={t("codeCopied")} />
                  <span className="text-xs text-fog">{uses} {ar ? "استخدام" : uses === 1 ? "use" : "uses"}</span>
                </div>
              )}
            </div>
          </details>
        </div>
      </nav>
    </section>
  );
}
