import {designMetadata} from "@/features/design/lib/meta";
import {setRequestLocale} from "next-intl/server";
import {toLocale} from "@/lib/i18n";
import {CatalogPage,type Query} from "@/features/design/catalog-page";
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Query>}){const locale=toLocale((await params).locale);setRequestLocale(locale);return <CatalogPage locale={locale} query={await searchParams}/>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return designMetadata(locale,"/shop","Shop · Misk Al Gazaal","Discover Misk Al Gazaal.","collection","all");}
