import {Link} from "@/i18n/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {toLocale} from "@/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string}>}){const ar=toLocale((await params).locale)==="ar",s=await getStorefrontSettings();return <div className="design-info"><h1>{ar?"المساعدة في طلبك":"Care for your order."}</h1><p>{ar?s.returnsTextAr:s.returnsText}</p><Link className="btn btn-primary" href="/contact?topic=complaint">{ar?"تواصل معنا":"Request assistance"}</Link><Link className="btn btn-secondary" href="/account/orders">{ar?"طلباتي":"My orders"}</Link></div>;}
