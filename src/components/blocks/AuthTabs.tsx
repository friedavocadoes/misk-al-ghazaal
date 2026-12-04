"use client";
import {SHOPPER_RETURN_KEY,safeExplicitAuthReturn,safeShopperReturn,shopperAuthDestination,shopperNavigationTarget} from "@/lib/auth-return";
import { GoogleIdentityButton } from "./GoogleIdentityButton";
import { LegalLinks } from "./LegalLinks";
import { haptic } from "@/lib/haptics";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GoogleGlyph } from "@/components/ui/brand-icons";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { getSiteUrl } from "@/lib/site-url";

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

function GoogleButton({ onClick, next, referral, busy }: { onClick: () => void; next: string; referral?: string; busy: boolean }) {
  const t = useTranslations("Account");
  return (
    <>
      {googleClientId ? <GoogleIdentityButton clientId={googleClientId} next={next} referral={referral} /> : <Button data-ios-haptic="on" variant="outline" className="w-full cursor-pointer" onClick={onClick} disabled={busy}>
        <GoogleGlyph className="size-[18px]" /> {t("google")}
      </Button>}
      <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-fog">
        <span className="h-px flex-1 bg-ink/10" />
        {t("or")}
        <span className="h-px flex-1 bg-ink/10" />
      </div>
    </>
  );
}

async function finishShopperSignIn(router: ReturnType<typeof useRouter>, next: string, ref?: string) {
  try {
    await fetch("/api/auth/ensure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref }),
    });
  } catch {
    /* Profile backfills on next visit. */
  }
  const target=shopperNavigationTarget(next);
  router.replace(target.href,{locale:target.locale});
  router.refresh();
}

function LoginPane({ next }: { next: string }) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const afterAuth = () => finishShopperSignIn(router, next);

  const emailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const { error } = await createBrowserClient().auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      haptic("error");
      setError(error.message);
      return;
    }
    haptic("success");
    await afterAuth();
  };

  const googleLogin = async () => {
    haptic("selection");
    if (busy) return;
    setBusy(true);
    setError("");
    const { error } = await createBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setBusy(false);
      haptic("error");
      setError(error.message);
    }
  };

  return (
    <>
      <GoogleButton onClick={googleLogin} next={next} busy={busy} />
      <form onSubmit={emailLogin} className="grid gap-3">
        <label className="grid gap-2"><span>{t("email")}</span><Input autoComplete="email" dir="ltr" placeholder={t("email")} type="email" required aria-label={t("email")} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="grid gap-2"><span>{t("password")}</span><Input autoComplete="current-password"  placeholder={t("password")} type="password" required aria-label={t("password")} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <div className="flex justify-end">
          <Link href="/account/forgot" className="text-xs text-espresso underline underline-offset-4 transition hover:text-gold">
            {t("forgot")}
          </Link>
        </div>
        {error && <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#9c2b2e]">{error}</p>}
        <Button data-ios-haptic="on" type="submit" disabled={busy}>
          {t("signIn")}
        </Button>
      </form>
    </>
  );
}

function RegisterPane({ next, initialRef }: { next: string; initialRef: string }) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [referral, setReferral] = useState(initialRef);
  const [promo, setPromo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkMail, setCheckMail] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const ref = referral.trim();
    const { data, error } = await createBrowserClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, signup_promo_opt_in: promo },
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
      },
    });
    if (error) {
      setBusy(false);
      haptic("error");
      setError(error.message);
      return;
    }
    haptic("success");
    if (data.session) {
      await finishShopperSignIn(router, next, ref);
    } else {
      setBusy(false);
      setCheckMail(true);
    }
  };

  const googleSignup = async () => {
    haptic("selection");
    if (busy) return;
    setBusy(true);
    setError("");
    const ref = referral.trim();
    const { error } = await createBrowserClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${getSiteUrl()}/auth/callback?next=${encodeURIComponent(next)}${ref ? `&ref=${encodeURIComponent(ref)}` : ""}`,
      },
    });
    if (error) {
      setBusy(false);
      haptic("error");
      setError(error.message);
    }
  };

  if (checkMail) {
    return <p className="border border-ink/10 bg-sand/50 p-6 text-center text-sm text-espresso">{t("checkMail")}</p>;
  }

  return (
    <>
      <GoogleButton onClick={googleSignup} next={next} referral={referral.trim()} busy={busy} />
      <form onSubmit={submit} className="grid gap-3">
        <label className="grid gap-2"><span>{t("fullName")}</span><Input autoComplete="name"  placeholder={t("fullName")} aria-label={t("fullName")} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="grid gap-2"><span>{t("email")}</span><Input autoComplete="email" dir="ltr" placeholder={t("email")} type="email" required aria-label={t("email")} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="grid gap-2"><span>{t("password")}</span><Input autoComplete="new-password"  placeholder={t("password")} type="password" required minLength={6} aria-label={t("password")} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <details className="auth-referral group rounded-[4px] border border-ink/10 px-4 py-3 transition-colors open:border-gold/30 open:bg-sand/30"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs text-espresso [&::-webkit-details-marker]:hidden">{t("referralPh")}<span aria-hidden="true" className="text-gold transition-transform group-open:rotate-45">+</span></summary>
        <Input
          placeholder={t("referralPh")}
          aria-label={t("referralPh")}
          value={referral}
          onChange={(e) => setReferral(e.target.value.toUpperCase())}
          className="mt-3 font-mono uppercase"
        />
        <p className="-mt-1 text-[12px] leading-relaxed text-fog">{t("referralHint")}</p></details>
        {error && <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#9c2b2e]">{error}</p>}
        <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-relaxed text-fog">
          <input
            type="checkbox"
            checked={promo}
            onChange={(e) => setPromo(e.target.checked)}
            className="mt-0.5 size-3 shrink-0 cursor-pointer accent-[#8a6d2f]"
          />
          <span>{t("promoOpt")}</span>
        </label>
        <Button data-ios-haptic="on" type="submit" disabled={busy}>
          {t("create")}
        </Button>
      </form>
    </>
  );
}

/** One-step auth: login + register as tabs on a single card. */
export function AuthTabs({ defaultTab }: { defaultTab: "login" | "register" }) {
  const t = useTranslations("Account");
  const locale = useLocale();
  const params = useSearchParams();
  const explicit=params.get("next");
  const [remembered,setRemembered]=useState<string|null>(null);
  useEffect(()=>{
    let previous:string|null=null;
    try{previous=safeShopperReturn(sessionStorage.getItem(SHOPPER_RETURN_KEY));}catch{}
    if(!previous&&document.referrer)try{const url=new URL(document.referrer);if(url.origin===location.origin)previous=safeShopperReturn(url.pathname+url.search);}catch{}
    queueMicrotask(() => setRemembered(previous));
  },[]);
  const next=shopperAuthDestination(safeExplicitAuthReturn(explicit)||remembered,locale);
  const ref = params.get("ref") ?? "";
  return (
    <Tabs dir={locale === "ar" ? "rtl" : "ltr"} defaultValue={defaultTab} className="w-full">
      {params.get("error") === "google" && <p role="alert" className="mb-4 text-sm text-red-800">{t("googleUnavailable")}</p>}
      <TabsList variant="default" className="mb-8 w-full">
        <TabsTrigger value="login">{t("login")}</TabsTrigger>
        <TabsTrigger value="register">{t("register")}</TabsTrigger>
      </TabsList>
      <TabsContent value="login">
        <LoginPane next={next} />
      </TabsContent>
      <TabsContent value="register">
        <RegisterPane next={next} initialRef={ref} />
      </TabsContent>
      <LegalLinks context="account" />
    </Tabs>
  );
}
