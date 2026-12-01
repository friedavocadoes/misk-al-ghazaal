"use client";
import { useEffect, type ReactNode } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { ShopperSignOut } from "@/components/blocks/ShopperSignOut";
import { useAccount } from "../lib/account";
import { useLocale } from "./providers";
/** Presentation only: authentication and ownership remain with the existing account routes. */
export function AccountFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname(),
    { t, locale } = useLocale(),
    user = useAccount((s) => s.user);
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".account-nav nav"),
      active = nav?.querySelector<HTMLElement>(".is-on");
    if (nav && active && nav.scrollWidth > nav.clientWidth) {
      const n = nav.getBoundingClientRect(),
        a = active.getBoundingClientRect();
      nav.scrollBy({ left: a.left - n.left - (n.width - a.width) / 2 });
    }
  }, [pathname, user]);
  if (
    !user ||
    /\/account\/(login|sign-in|register|forgot|reset)$/.test(pathname)
  )
    return <div className="legacy-surface">{children}</div>;
  const links = [
    ["/account", t.more.acct.nav.overview],
    ["/account/orders", t.more.acct.nav.orders],
    ["/account/addresses", t.more.acct.nav.addresses],
    ["/account/wishlist", t.more.acct.nav.wishlist],
    ["/account/settings", t.more.acct.nav.settings],
    ["/account/coupons", locale === "ar" ? "مكافآتي" : "Rewards"],
    ["/account/ratings", locale === "ar" ? "تقييماتي" : "My ratings"],
    [
      "/account/notifications",
      locale === "ar" ? "تفضيلات التواصل" : "Communication preferences",
    ],
  ];
  return (
    <div className="container section-sm account">
      <aside className="account-nav" aria-label={t.more.acct.account}>
        <p className="eyebrow">{t.more.acct.account}</p>
        <nav>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`account-link${pathname === href ? " is-on" : ""}`}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
          <ShopperSignOut />
        </nav>
      </aside>
      <div className="account-main legacy-surface">{children}</div>
    </div>
  );
}
