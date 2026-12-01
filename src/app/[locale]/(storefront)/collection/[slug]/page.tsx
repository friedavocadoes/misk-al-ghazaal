import {redirect} from "@/i18n/navigation";
import {setRequestLocale} from "next-intl/server";
import {toLocale} from "@/lib/i18n";
import {CatalogPage,type Query} from "@/features/design/catalog-page";
import type {Metadata} from "next";
import {getCollections,getCollectionBySlug} from "@/lib/store";
import {getPageSeo,seoMetadata,stripHtml} from "@/lib/seo";
import {tx} from "@/lib/i18n";
const ALIASES:Record<string,string>={"holy-odh":"holy-oudh","misk-al-ghazaal-from-manufacturer":"misk-al-ghazaal"};
export async function generateStaticParams() {
  const all = await getCollections();
  return all.map((c) => ({ slug: c.slug }));
}



export async function generateMetadata(
  props: PageProps<"/[locale]/collection/[slug]">,
): Promise<Metadata> {
  const { slug: raw, locale: rawLocale } = await props.params;
  const locale = toLocale(rawLocale);
  const slug = ALIASES[raw] ?? raw;
  const [category, seo] = await Promise.all([
    slug === "all" ? null : getCollectionBySlug(slug),
    getPageSeo("collection", slug),
  ]);
  const title = category
    ? tx(category.title, category.titleAr, locale)
    : "Shop All";
  return seoMetadata(
    seo,
    {
      title: `${title} — Misk Al Gazaal`,
      description: category?.description
        ? stripHtml(category.description).slice(0, 160)
        : `${title}: authentic perfumes, dukhoon and oudh from the manufacturer.`,
    },
    locale,
  );
}

export default async function Page({params,searchParams}:{params:Promise<{locale:string;slug:string}>;searchParams:Promise<Query>}){const {locale:raw,slug}=await params;const locale=toLocale(raw);setRequestLocale(locale);if(slug==="originales")redirect({href:"/originales",locale});const category=await getCollectionBySlug(slug);return <CatalogPage locale={locale} query={await searchParams} collection={ALIASES[slug]??slug} title={category?tx(category.title,category.titleAr,locale):undefined}/>;}
