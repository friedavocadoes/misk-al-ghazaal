import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {toLocale} from "@/lib/i18n";
import {Link} from "@/i18n/navigation";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),s=await getStorefrontSettings();if(!s.features.discoverySet)notFound();return <div className="design-info"><h1>{s.content[`page.discovery-set.title.${locale}`]||"Discovery sets"}</h1><p>{s.content[`page.discovery-set.body.${locale}`]||"Contact the house to find out more."}</p><Link className="btn btn-primary" href="/pages/contact?topic=meeting">{locale==="ar"?"تواصل معنا":"Contact us"}</Link></div>;}
