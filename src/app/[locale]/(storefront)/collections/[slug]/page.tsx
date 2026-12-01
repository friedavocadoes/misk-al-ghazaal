import {redirect} from "@/i18n/navigation";
import {designMetadata} from "@/features/design/lib/meta";
import {setRequestLocale} from "next-intl/server";
import {toLocale} from "@/lib/i18n";
import {CatalogPage,type Query} from "@/features/design/catalog-page";
export default async function Page({params,searchParams}:{params:Promise<{locale:string;slug:string}>;searchParams:Promise<Query>}){const {locale:raw,slug}=await params;const locale=toLocale(raw);setRequestLocale(locale);if(slug==="originales")redirect({href:"/originales",locale});return <CatalogPage locale={locale} query={await searchParams} line={slug}/>;}

export async function generateMetadata({params}:{params:Promise<{locale:string;slug:string}>}){const {locale:raw,slug}=await params;return designMetadata(toLocale(raw),`/collections/${slug}`,slug.replace(/-/g," ")+" · Misk Al Gazaal","Discover the collection.","collection",slug);}
