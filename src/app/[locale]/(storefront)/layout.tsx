import { publicProduct } from "@/lib/public-catalog";
import {getMediaManifest} from "@/lib/media-manifest";
import {StorefrontMediaProvider} from "@/components/ui/storefront-image";
import {getStorefrontBootstrap} from "@/lib/storefront-bootstrap";
import {RememberShopperPage} from "@/features/design/components/remember-shopper-page";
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
import { AdminEditBar } from "@/components/blocks/AdminEditBar";
import { DesignRuntime } from "@/features/design/components/runtime";
import { DesignChrome } from "@/features/design/components/chrome";
export default async function StorefrontLayout(props: LayoutProps<"/[locale]">) {
 const {locale:raw}=await props.params;const locale=toLocale(raw);setRequestLocale(locale);
 const {campaigns,products,settings,lineups,collections}=await getStorefrontBootstrap();
 return <StorefrontMediaProvider manifest={getMediaManifest()}><CartProvider><WishlistProvider><DesignRuntime locale={locale} products={products.map(publicProduct)} settings={settings} campaigns={campaigns} lineups={lineups} collections={collections}>
 <RememberShopperPage/><StorefrontHaptics/><CartAbandonmentSurvey/><StorefrontToasts/><ReviewInvitation/><PrivacyNotice/>
 <DesignChrome editor={<Suspense fallback={null}><StaffEditBar/></Suspense>}>{props.children}</DesignChrome>
 </DesignRuntime></WishlistProvider></CartProvider></StorefrontMediaProvider>;
}

async function StaffEditBar(){const session=await getAdminSession();return session?.role==="super_admin"?<AdminEditBar/>:null;}
