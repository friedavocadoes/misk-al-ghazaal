import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {GiftsPage} from "@/features/design/components/gifts-page";
import {getPageSeo,seoMetadata} from "@/lib/seo";
import {toLocale} from "@/lib/i18n";
export async function generateMetadata({params}:{params:Promise<{locale:string}>}){return seoMetadata(await getPageSeo("gifts",""),{title:"Gifts · Misk Al Gazaal",description:"Find a gift from Misk Al Gazaal."},toLocale((await params).locale));}
export default async function Page(){if(!(await getStorefrontSettings()).features.gifts)notFound();return <GiftsPage/>;}
