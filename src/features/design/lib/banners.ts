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
    cta: {
      label: { en: b.cta ?? "Explore", ar: b.ctaAr ?? b.cta ?? "اكتشف" },
      href: b.href ?? "/shop",
    },
    tab: {
      en: b.title ?? String(i + 1),
      ar: b.titleAr ?? b.title ?? String(i + 1),
    },
  }));
}
