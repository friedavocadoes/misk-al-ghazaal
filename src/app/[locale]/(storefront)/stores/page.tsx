import {getPageSeo} from "@/lib/seo";
import {tx} from "@/lib/i18n";
import {designMetadata} from "@/features/design/lib/meta";
import {createPublicClient} from "@/lib/supabase/public";
import {toLocale} from "@/lib/i18n";
import {Link} from "@/i18n/navigation";
import {getDict} from "@/features/design/lib/i18n";
import {config} from "@/features/design/lib/config";
import type {RetailStore} from "@/lib/types";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),t=getDict(locale);const seo=await getPageSeo("locate-us","");const {data,error}=await createPublicClient().from("retail_stores").select("*").eq("active",true).order("sort").order("name");if(error&&!['PGRST205','42P01'].includes(error.code))throw error;const stores=(data??[]) as RetailStore[];return <div className="container section-sm"><h1 className="h1">{tx(seo?.h1??"",seo?.h1Ar,locale)||t.pages.storesTitle}</h1><p className="lead muted" style={{margin:"16px 0 48px"}}>{t.pages.storesLead}</p>{stores.length?<div className="cards-3">{stores.map(s=><div key={s.id} className="article-card"><h2 className="h3"><Link href={`/stores/${s.id}`}>{locale==="ar"?s.name_ar||s.name:s.name}</Link></h2><p className="muted">{locale==="ar"?s.address_ar||s.address:s.address}</p><p>{locale==="ar"?s.hours_ar||s.hours:s.hours}</p>{s.phone&&<a className="link" href={`tel:${s.phone}`}>{s.phone}</a>}<Link className="btn btn-secondary btn-sm" href={`/stores/${s.id}`}>{t.more.store.directions}</Link></div>)}</div>:<div className="summary-box"><p>{t.pages.storesEmpty}</p><a href={`https://wa.me/${config.whatsappNumber}`} className="btn btn-primary">WhatsApp</a></div>}</div>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return designMetadata(locale,"/stores","Stores · Misk Al Gazaal","Discover Misk Al Gazaal.","locate-us","");}
