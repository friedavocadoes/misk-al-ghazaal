import {setRequestLocale} from "next-intl/server";
import {toLocale} from "@/lib/i18n";
import {CatalogPage,type Query} from "@/features/design/catalog-page";
export default async function Page({params,searchParams}:{params:Promise<{locale:string;category:string}>;searchParams:Promise<Query>}){const {locale:raw,category}=await params;const locale=toLocale(raw);setRequestLocale(locale);return <CatalogPage locale={locale} query={await searchParams} category={category}/>;}
