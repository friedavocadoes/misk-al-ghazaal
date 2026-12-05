import "server-only";
import {unstable_cache} from "next/cache";
import {getNavigationBanners,getProducts,getLineups,getCollections} from "./store";
import {getStorefrontSettings} from "./storefront-settings";
/** Anonymous public data only. Account, orders, consent and quote authorization never enter this cache. */
export const getStorefrontBootstrap=unstable_cache(async()=>{
 const [campaigns,products,settings,lineups,collections]=await Promise.all([getNavigationBanners(),getProducts(),getStorefrontSettings(),getLineups(),getCollections()]);
 return {campaigns,products,settings,lineups,collections};
},["storefront-bootstrap-v2-checkout"],{revalidate:60,tags:["catalog-search","storefront-chrome"]});
