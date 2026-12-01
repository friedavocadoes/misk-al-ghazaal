import {getStorefrontSettings} from "@/lib/storefront-settings";
import {toLocale} from "@/lib/i18n";
import {Link} from "@/i18n/navigation";
export const metadata={title:"Gift wrapping · Misk Al Gazaal"};
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),s=await getStorefrontSettings();return <div className="design-info"><h1>{locale==="ar"?s.giftWrapTitleAr:s.giftWrapTitle}</h1><p>{locale==="ar"?s.giftWrapBodyAr:s.giftWrapBody}</p><Link href="/contact?topic=meeting" className="btn btn-primary">{locale==="ar"?"تواصل معنا":"Discuss your gift"}</Link></div>;}
