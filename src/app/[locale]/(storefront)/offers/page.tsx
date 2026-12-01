import {CatalogPage} from "@/features/design/catalog-page";
import {toLocale} from "@/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return <CatalogPage locale={locale} query={{sale:"1"}} title={locale==="ar"?"العروض":"Offers"}/>;}
