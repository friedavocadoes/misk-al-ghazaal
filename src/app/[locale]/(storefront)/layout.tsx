import { PrivacyNotice } from "@/components/analytics/PrivacyNotice";
import { StorefrontHaptics } from "@/components/blocks/StorefrontHaptics";
import { CartAbandonmentSurvey } from "@/components/analytics/CartAbandonmentSurvey";
import {ReviewInvitation} from "@/components/blocks/ReviewInvitation";
import { StorefrontToasts } from "@/components/blocks/StorefrontToasts";
import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/lib/i18n";
import { getAdminSession } from "@/lib/admin-auth";
import { CartProvider } from "@/lib/cart";
import { WishlistProvider } from "@/lib/wishlist";
import { getNavigationBanners, getProducts, getLineups, getCollections, rankProducts } from "@/lib/store";
import { getStorefrontSettings } from "@/lib/storefront-settings";
import { AdminEditBar } from "@/components/blocks/AdminEditBar";
import { DesignRuntime } from "@/features/design/components/runtime";
import { DesignChrome } from "@/features/design/components/chrome";
export default async function StorefrontLayout(props: LayoutProps<"/[locale]">) {
 const {locale:raw}=await props.params;const locale=toLocale(raw);setRequestLocale(locale);
 const session=await getAdminSession();
 const [campaigns,products,settings,lineups,collections]=await Promise.all([getNavigationBanners(),getProducts(),getStorefrontSettings(),getLineups(),getCollections()]);
 return <CartProvider><WishlistProvider><DesignRuntime locale={locale} products={rankProducts(products)} settings={settings} campaigns={campaigns} lineups={lineups} collections={collections}>
 <StorefrontHaptics/><CartAbandonmentSurvey/><StorefrontToasts/><ReviewInvitation/><PrivacyNotice/>
 <DesignChrome editor={session?.role==="super_admin"?<AdminEditBar/>:null}>{props.children}</DesignChrome>
 </DesignRuntime></WishlistProvider></CartProvider>;
}
