import {getProducts,getProductBySlug} from "@/lib/store";
import {isOriginales} from "@/lib/product-path";
import {notFound} from "next/navigation";
import {DesignProductPage} from "@/features/design/product-page";
import {toLocale} from "@/lib/i18n";
import {setRequestLocale} from "next-intl/server";
export {generateMetadata} from "../../product/[slug]/page";
export default async function Page({params}:{params:Promise<{locale:string;slug:string}>}){const {locale:raw,slug}=await params;const locale=toLocale(raw);setRequestLocale(locale);const product=await getProductBySlug(slug);if(!product||!isOriginales(product))notFound();return <DesignProductPage locale={locale} slug={slug}/>;}

export async function generateStaticParams(){return (await getProducts()).filter(isOriginales).map(p=>({slug:p.slug}));}
