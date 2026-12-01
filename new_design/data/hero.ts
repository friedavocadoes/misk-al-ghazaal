/**
 * Home hero slides.
 * To use a video on a slide: put the file in /public/videos (MP4, H.264, muted, 6–10s loop, under ~4MB)
 * and set `video: '/videos/your-file.mp4'`. The image stays as the poster shown while the video loads,
 * on slow connections, and for visitors who prefer reduced motion.
 */
import type { Locale } from '@/lib/i18n';

export interface HeroSlide {
  id: string;
  image: string;
  video?: string;
  /** Where the bottle sits in the image, so text never covers it. */
  focus?: string;
  eyebrow: Record<Locale, string>;
  title: Record<Locale, string>;
  line: Record<Locale, string>;
  cta: { label: Record<Locale, string>; href: string };
  cta2?: { label: Record<Locale, string>; href: string };
  /** Short label for the progress control. */
  tab: Record<Locale, string>;
}

const IMG = 'https://wktlhknznnkbdmjfqicz.supabase.co/storage/v1/object/public/products/';

export const heroSlides: HeroSlide[] = [
  {
    id: 'legend',
    image: '/videos/hero-main.webp',
    video: '/videos/hero-main.mp4',
    focus: '50% 50%',
    eyebrow: { en: 'Misk Al Gazaal', ar: 'مسك الغزال' },
    title: { en: 'Perfumery of legend.', ar: 'عطور الأسطورة.' },
    line: { en: 'Arabian perfumery, made in the UAE and worn close to skin.', ar: 'عطور عربية، صُنعت في الإمارات لتبقى قريبة من البشرة.' },
    cta: { label: { en: 'Shop perfumes', ar: 'تسوّق العطور' }, href: '/shop/perfumes' },
    cta2: { label: { en: 'Discover oud & bakhoor', ar: 'اكتشف العود والبخور' }, href: '/shop/oud' },
    tab: { en: 'The house', ar: 'الدار' },
  },
  {
    id: 'originales',
    image: '/videos/hero-originales.webp',
    video: '/videos/hero-originales.mp4',
    focus: '50% 50%',
    eyebrow: { en: 'Originales', ar: 'أوريجينالز' },
    title: { en: 'Our most precious compositions.', ar: 'أثمن تركيباتنا.' },
    line: { en: 'Extrait de parfum, made to stay with you from morning to majlis.', ar: 'خلاصة عطر تبقى معك من الصباح إلى المجلس.' },
    cta: { label: { en: 'Explore Originales', ar: 'اكتشف أوريجينالز' }, href: '/collections/originales' },
    tab: { en: 'Originales', ar: 'أوريجينالز' },
  },
  {
    id: 'gifts',
    image: '/videos/hero-gifts.webp',
    video: '/videos/hero-gifts.mp4',
    focus: '50% 50%',
    eyebrow: { en: 'Gifting', ar: 'الهدايا' },
    title: { en: 'Gifts they’ll remember.', ar: 'هدايا لا تُنسى.' },
    line: { en: 'Wrapped by hand, with your message inside.', ar: 'مغلفة يدويًا، مع رسالتك بداخلها.' },
    cta: { label: { en: 'Shop gifts', ar: 'تسوّق الهدايا' }, href: '/gifts' },
    tab: { en: 'Gifts', ar: 'الهدايا' },
  },
];

export const HERO_SLIDE_SECONDS = 6;
