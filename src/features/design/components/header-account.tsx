"use client";
import { useEffect, useRef } from "react";
import { Link } from "@/i18n/navigation";
import { useLocale } from "./providers";
import { IconUser } from "./ui/icons";
import { ShopperAvatar } from "@/components/ui/avatar";
import { ShopperSignOut } from "@/components/blocks/ShopperSignOut";
import type { AccountIdentity } from "../lib/account";

export function HeaderAccount({ user, loginHref, mobile = false, onNavigate }: {
  user: AccountIdentity | null;
  loginHref: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const { t, locale } = useLocale();
  const root = useRef<HTMLDetailsElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const close = () => { if (root.current) root.current.open = false; };
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && root.current?.open) { close(); root.current.querySelector("summary")?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { clearTimeout(timer.current); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  if (!user) return <Link href={loginHref} className={mobile ? "mm-acct" : "icon-btn"} aria-label={t.more.acct.signIn} onClick={onNavigate}><IconUser />{mobile && t.more.acct.signIn}</Link>;
  const links = [
    ["/account", t.more.acct.account],
    ["/account/orders", t.more.acct.nav.orders],
    ["/account/coupons", locale === "ar" ? "مكافآتي" : "Rewards"],
    ["/account/notifications", locale === "ar" ? "تفضيلات التواصل" : "Communication preferences"],
  ];
  return <details ref={root} className={`header-account${mobile ? " is-mobile" : ""}`}
    onMouseEnter={() => { cancel(); if (window.matchMedia("(hover: hover)").matches && !mobile && root.current) root.current.open = true; }}
    onMouseLeave={() => { if (!mobile) timer.current = setTimeout(close, 180); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) close(); }}>
    <summary aria-label={t.more.acct.account} className={mobile ? "mm-acct" : "icon-btn"}>
      {user.avatar ? <ShopperAvatar url={user.avatar} name={user.name} className="header-account-avatar" /> : <IconUser />}
      {mobile && t.more.acct.account}
    </summary>
    <div className="header-account-panel">
      <div className="header-account-identity">
        <ShopperAvatar url={user.avatar} name={user.name || user.email} className="header-account-avatar" />
        <div><strong>{user.name || user.email}</strong><span dir="ltr">{user.email}</span></div>
      </div>
      <nav aria-label={t.more.acct.account}>{links.map(([href, label]) => <Link key={href} href={href} onClick={() => { close(); onNavigate?.(); }}>{label}</Link>)}</nav>
      <ShopperSignOut className="header-account-signout" />
    </div>
  </details>;
}
