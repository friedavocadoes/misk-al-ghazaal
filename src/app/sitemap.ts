import {getStorefrontSettings} from "@/lib/storefront-settings";
import type { MetadataRoute } from "next";
import { getBlogs, blogUrl } from "@/lib/blogs";
import { getProducts, getCollections, getLineups } from "@/lib/store";
import { getSitemapOrigin } from "@/lib/site-url";
import { createPublicClient } from "@/lib/supabase/public";
import { PAGES } from "@/lib/info-pages";
import { ORIGINALES_ENABLED, isOriginales, originalesPath } from "@/lib/product-path";

export const revalidate = 3600;

interface SitemapPage {
  path: string;
  seoType?: string;
  slug?: string;
  fixedCanonical?: boolean;
  images?: string[];
  lastModified?: Date;
}
interface SeoRule {
  page_type: string;
  slug: string;
  robots: string | null;
  canonical: string | null;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, products, collections, seoResult, lineups, settings] = await Promise.all([
    getBlogs(), getProducts(), getCollections(),
    createPublicClient().from("page_seo").select("page_type,slug,robots,canonical"),getLineups(),getStorefrontSettings(),
  ]);
  // The SEO table is optional only while its migration is pending.
  if (seoResult.error && !["PGRST205", "42P01"].includes(seoResult.error.code)) throw seoResult.error;
  const rules = new Map(((seoResult.data ?? []) as SeoRule[]).map(row => [row.page_type + ":" + row.slug, row]));
  const origin = getSitemapOrigin();
  const pages: SitemapPage[] = [
    { path: "/", seoType: "home" },
    { path: "/shop", seoType: "collection", slug:"all" },

    { path: "/scent-finder", seoType: "find-your-scent" },
    ...(settings.features.gifts?[{path:"/gifts",seoType:"gifts"}]:[]),
    { path: "/private-label", seoType: "private-label" },
    { path: "/stores", seoType: "locate-us" },
    { path: "/journal", seoType: "blog" },
    ...Object.keys(PAGES).filter(slug => !["wishlist", "sitemap","about"].includes(slug)).map(slug => ({
      path: "/pages/" + slug, seoType: "info", slug,
    })),
    {path:"/our-house",seoType:"info",slug:"about"},
    ...lineups.map(line=>({path:`/collections/${line.slug}`,seoType:"collection",slug:line.slug})),
    ...Object.entries({compare:"compare",glossary:"glossary",authenticity:"authenticity",press:"press","gift-wrap":"giftWrap","corporate-gifting":"corporateGifting","discovery-set":"discoverySet"}).filter(([,feature])=>settings.features[feature as keyof typeof settings.features]).map(([path])=>({path:`/${path}`,seoType:"info",slug:path})),
    ...products.map(product => ({
      path: isOriginales(product) ? originalesPath(product) : "/product/" + encodeURIComponent(product.slug),
      seoType: isOriginales(product) ? undefined : "product",
      slug: product.slug, images: product.images,
    })),
    ...collections.filter(collection => !(
      (ORIGINALES_ENABLED && collection.slug === "originales") ||
      ["all","holy-odh", "misk-al-ghazaal-from-manufacturer"].includes(collection.slug)
    )).map(collection => ({
      path: "/collection/" + encodeURIComponent(collection.slug),
      seoType: "collection", slug: collection.slug,
      images: collection.image ? [collection.image] : [],
    })),
    ...posts.map(post => ({
      path: blogUrl(post), images: post.image ? [post.image] : [],
      ...(Number.isFinite(Date.parse(post.updated_at)) ? { lastModified: new Date(post.updated_at) } : {}),
    })),
  ];
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const page of pages) {
    const rule = page.seoType ? rules.get(page.seoType + ":" + (page.slug ?? "")) : undefined;
    if (rule?.robots?.toLowerCase().includes("noindex")) continue;
    const languages = Object.fromEntries(["en", "ar"].flatMap(locale => {
      const url = new URL((locale === "ar" ? "/ar" : "") + page.path, origin).href;
      if (rule?.canonical && !page.fixedCanonical && new URL(rule.canonical, origin).href !== url) return [];
      return [[locale, url]];
    }));
    const images = [...new Set((page.images ?? []).flatMap(image => {
      if (!image) return [];
      try {
        const url = new URL(image, origin);
        return ["https:", "http:"].includes(url.protocol) ? [url.href] : [];
      } catch { return []; }
    }))];
    for (const url of Object.values(languages)) {
      entries.set(url, {
        url, alternates: { languages },
        ...(page.lastModified ? { lastModified: page.lastModified } : {}),
        ...(images.length ? { images } : {}),
      });
    }
  }
  return [...entries.values()];
}
