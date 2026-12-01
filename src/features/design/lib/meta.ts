import "server-only";
import { getPageSeo, seoMetadata, type SeoPageType } from "@/lib/seo";
import type { Metadata } from "next";
export async function designMetadata(
  locale: "en" | "ar",
  path: string,
  title: string,
  description: string,
  type: SeoPageType = "info",
  slug = path.replace(/^\//, ""),
): Promise<Metadata> {
  const seo = await getPageSeo(type, slug);
  const meta = seoMetadata(seo, { title, description }, locale);
  return {
    ...meta,
    alternates: {
      ...meta.alternates,
      canonical: seo?.canonical ?? `${locale === "ar" ? "/ar" : ""}${path}`,
      languages: { en: path, ar: `/ar${path === "/" ? "" : path}` },
    },
  };
}
