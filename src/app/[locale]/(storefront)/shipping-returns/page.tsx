import {Link} from "@/i18n/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {toLocale} from "@/lib/i18n";
import {formatAED} from "@/lib/utils";
export default async function Page({params}:{params:Promise<{locale:string}>}){const ar=toLocale((await params).locale)==="ar",s=await getStorefrontSettings();return <div className="design-info"><h1>{ar?"التوصيل والإرجاع":"Shipping & returns"}</h1><p>{ar?s.deliveryTextAr:s.deliveryText}</p><p>{ar?"رسوم التوصيل":"Delivery fee"}: {formatAED(s.shippingFee)}</p>{s.freeShippingEnabled&&<p>{ar?"توصيل مجاني للطلبات من":"Free delivery for orders from"} {formatAED(s.freeShippingMinimum)}</p>}<p>{ar?s.returnsTextAr:s.returnsText}</p><Link className="btn btn-primary" href="/contact">{ar?"تواصل معنا":"Contact us"}</Link></div>;}
