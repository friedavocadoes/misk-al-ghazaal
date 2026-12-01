import {HomeExtras} from "@/features/design/home-extras";
import type {Metadata} from "next";
import {setRequestLocale} from "next-intl/server";
import {toLocale} from "@/lib/i18n";
import {getPageSeo,seoMetadata,customJsonLd} from "@/lib/seo";
import {SeoJsonLd} from "@/components/blocks/SeoJsonLd";
import {getHeroSlides,getHomepageSections,getBrandBanners,getProductsBySlugs,getProductsByCollection} from "@/lib/store";
import {DesignHome} from "@/features/design/components/home-page";
import {bannerSlides} from "@/features/design/lib/banners";
export async function generateMetadata(
  props: PageProps<"/[locale]">,
): Promise<Metadata> {
  const { locale: raw } = await props.params;
  const locale = toLocale(raw);
  const seo = await getPageSeo("home");
  return seoMetadata(
    seo,
    {
      title: "Misk Al Gazaal — Perfumes, Dukhoon & Bakhoor",
      description:
        "Authentic Misk Al Gazaal perfumes, dukhoon and bakhoor — direct from manufacturer, delivered across the UAE.",
    },
    locale,
  );
}

export default async function Home(props:PageProps<"/[locale]">){const {locale:raw}=await props.params;const locale=toLocale(raw);setRequestLocale(locale);const [slides,sections,seo,brands]=await Promise.all([getHeroSlides(),getHomepageSections(true),getPageSeo("home"),getBrandBanners()]);const primary=sections.find(s=>s.kind==="products_carousel");const primaryRows=primary?(primary.config.mode==="manual"?await getProductsBySlugs(primary.config.slugs??[]):await getProductsByCollection(primary.config.collection??"best-sellers")):undefined;const primarySlugs=primaryRows?.slice(0,primary?.config.limit??8).map(p=>p.slug);const hero=bannerSlides(slides);if(seo?.h1&&hero[0])hero[0].title={en:seo.h1,ar:seo.h1Ar||seo.h1};return <><SeoJsonLd blocks={customJsonLd(seo)}/>{!hero.length&&<h1 className="sr-only">{seo?.h1||"Misk Al Gazaal"}</h1>}<DesignHome slides={hero} sections={sections} brandBanners={brands} primarySlugs={primarySlugs}/><HomeExtras sections={sections} locale={locale}/></>;}
