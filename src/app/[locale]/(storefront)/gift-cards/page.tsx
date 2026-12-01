import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {toLocale} from "@/lib/i18n";
import {Link} from "@/i18n/navigation";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),s=await getStorefrontSettings();if(!s.features.giftCards)notFound();return <div className="design-info"><h1>{s.content[`page.gift-cards.title.${locale}`]||(locale==="ar"?"بطاقات الهدايا":"Gift cards")}</h1><p>{s.content[`page.gift-cards.body.${locale}`]||(locale==="ar"?"تواصل معنا لمعرفة المزيد.":"Speak with the house about gift options.")}</p><Link className="btn btn-primary" href="/pages/contact?topic=meeting">{locale==="ar"?"تواصل معنا":"Contact us"}</Link></div>;}
