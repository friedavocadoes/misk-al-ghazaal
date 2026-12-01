import type { Banner } from "@/lib/types";
import { bannerIsVideo } from "@/lib/banner-config";
import type { HeroSlide } from "../data/hero";
export function bannerSlides(banners: Banner[]): HeroSlide[] {
  return banners.map((b, i) => ({
    id: b.id ?? String(i),
    image: bannerIsVideo(b.src) ? b.fallback : b.src,
    video: bannerIsVideo(b.src) ? b.src : undefined,
    mobileImage: b.mobileSrc
      ? bannerIsVideo(b.mobileSrc)
        ? b.mobileFallback
        : b.mobileSrc
      : undefined,
    mobileVideo:
      b.mobileSrc && bannerIsVideo(b.mobileSrc) ? b.mobileSrc : undefined,
    align: b.align,
    focus: b.focal,
    eyebrow: {
      en: ["center", "bottom-left", "bottom-center"].includes(b.eyebrow ?? "")
        ? ""
        : (b.eyebrow ?? ""),
      ar: b.eyebrowAr ?? "",
    },
    title: { en: b.title ?? "", ar: b.titleAr ?? b.title ?? "" },
    line: { en: b.desc ?? "", ar: b.descAr ?? b.desc ?? "" },
    cta: b.href?.trim() || b.cta?.trim() || b.ctaAr?.trim() ? {
      label: { en: b.cta?.trim() || b.ctaAr?.trim() || "Explore", ar: b.ctaAr?.trim() || b.cta?.trim() || "اكتشف" },
      href: b.href?.trim() || "/shop",
    } : undefined,
    tab: {
      en: b.title ?? String(i + 1),
      ar: b.titleAr ?? b.title ?? String(i + 1),
    },
  }));
}
