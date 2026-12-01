import {getPageSeo} from "@/lib/seo";
import {tx} from "@/lib/i18n";
import {toLocale} from "@/lib/i18n";
import {designMetadata} from "@/features/design/lib/meta";
import {ScentFinder} from "@/features/design/components/scent-finder";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale),seo=await getPageSeo("find-your-scent","");return <ScentFinder heading={tx(seo?.h1??"",seo?.h1Ar,locale)||undefined}/>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return designMetadata(locale,"/scent-finder","Find your scent · Misk Al Gazaal","Discover Misk Al Gazaal.","find-your-scent","");}
