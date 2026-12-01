/**
 * Home hero slides.
 * To use a video on a slide: put the file in /public/videos (MP4, H.264, muted, 6–10s loop, under ~4MB)
 * and set `video: '/videos/your-file.mp4'`. The image stays as the poster shown while the video loads,
 * on slow connections, and for visitors who prefer reduced motion.
 */
import type { Locale } from "@/features/design/lib/i18n";

export interface HeroSlide {
  id: string;
  image: string;
  mobileImage?: string;
  mobileVideo?: string;
  align?: string;
  video?: string;
  /** Where the bottle sits in the image, so text never covers it. */
  focus?: string;
  eyebrow: Record<Locale, string>;
  title: Record<Locale, string>;
  line: Record<Locale, string>;
  cta?: { label: Record<Locale, string>; href: string };
  cta2?: { label: Record<Locale, string>; href: string };
  /** Short label for the progress control. */
  tab: Record<Locale, string>;
}

export const HERO_SLIDE_SECONDS = 6;
