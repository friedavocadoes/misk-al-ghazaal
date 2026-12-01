import {Link} from "@/i18n/navigation";
import {toLocale} from "@/lib/i18n";
export const metadata={title:"Track your order",robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{locale:string}>}){const ar=toLocale((await params).locale)==="ar";return <div className="design-info"><h1>{ar?"تتبع طلبك":"Your order, close by."}</h1><p>{ar?"افتح الرابط الخاص الذي أرسلناه إليك، أو سجّل الدخول للاطلاع على طلباتك.":"Open the private link sent with your order updates, or sign in to view your orders."}</p><Link className="btn btn-primary" href="/account/orders">{ar?"طلباتي":"My orders"}</Link><Link className="btn btn-secondary" href="/contact?topic=complaint">{ar?"تواصل معنا":"Get help"}</Link></div>;}
