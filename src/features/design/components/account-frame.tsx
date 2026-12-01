"use client";
import {type ReactNode} from "react";
import {Link,usePathname} from "@/i18n/navigation";
import {ShopperSignOut} from "@/components/blocks/ShopperSignOut";
import {useLocale} from "./providers";
/** The overview already has an action grid; subpages get one compact navigation menu. */
export function AccountFrame({children,signedIn=false}:{children:ReactNode;signedIn?:boolean}){
 const pathname=usePathname(),{t,locale}=useLocale();
 if(/\/account\/(login|sign-in|register|forgot|reset)$/.test(pathname))return <div className="legacy-surface">{children}</div>;
 if(!signedIn)return <div className="legacy-surface">{children}</div>;
 if(pathname==="/account"||pathname==="/account/")return <div className="account-workspace">{children}</div>;
 const links=[
 ["/account",t.more.acct.nav.overview],["/account/orders",t.more.acct.nav.orders],["/account/addresses",t.more.acct.nav.addresses],["/account/wishlist",t.more.acct.nav.wishlist],["/account/settings",t.more.acct.nav.settings],["/account/coupons",locale==="ar"?"مكافآتي":"Rewards"],["/account/ratings",locale==="ar"?"تقييماتي":"My ratings"],["/account/notifications",locale==="ar"?"تفضيلات التواصل":"Communication preferences"]];
 return <div className="account-workspace">
  <header className="account-toolbar"><Link href="/account" className="link">{locale==="ar"?"حسابي":"My account"}</Link>
   <details className="account-section-menu" key={pathname}><summary>{links.find(([url])=>pathname.startsWith(url)&&url!=="/account")?.[1]||(locale==="ar"?"خيارات الحساب":"Account menu")} <span aria-hidden>⌄</span></summary><nav aria-label={t.more.acct.account}>{links.map(([url,label])=><Link key={url} href={url} aria-current={pathname===url?"page":undefined}>{label}</Link>)}</nav></details>
   <ShopperSignOut className="account-signout" />
  </header><div className="account-page-content legacy-surface">{children}</div>
 </div>;
}
