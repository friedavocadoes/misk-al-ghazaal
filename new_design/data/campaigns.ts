/**
 * Seasonal campaigns (Fix plan task 29, MAG-029).
 *
 * A campaign runs by itself between `start` and `end` (Dubai time, both days included) once `approved` is true.
 * While it runs it can:
 *   - put its own slide first in the Home hero (`heroSlide`),
 *   - lead the announcement bar with its message (`announcement`),
 *   - show a curated gift edit at the top of /gifts (`giftEdit`).
 * Pages refresh hourly (see app/[locale]/layout.tsx), so a campaign starts and ends within an hour of its dates.
 *
 * To preview one before approval: set `previewCampaign` in lib/config.ts to its id and run `npm run dev`.
 * Islamic dates move with the moon sighting: confirm them a week ahead and adjust.
 */
import type { Locale } from '@/lib/i18n';
import type { HeroSlide } from './hero';

export interface Campaign {
  id: string;
  name: string;
  /** YYYY-MM-DD, Dubai time, inclusive. */
  start: string;
  end: string;
  /** Only approved campaigns go live on their dates. */
  approved: boolean;
  heroSlide?: HeroSlide;
  announcement?: Record<Locale, string>;
  giftEdit?: { eyebrow: Record<Locale, string>; title: Record<Locale, string>; line: Record<Locale, string>; slugs: string[] };
}

// Draft copy and product picks. TODO (owner): approve wording, picks and dates; replace images with campaign shoots.
export const campaigns: Campaign[] = [
  {
    id: 'national-day-2026',
    name: 'UAE National Day 2026',
    start: '2026-11-28',
    end: '2026-12-03',
    approved: false,
    heroSlide: {
      id: 'national-day',
      image: '/videos/hero-house.webp',
      video: '/videos/hero-house.mp4',
      focus: '50% 50%',
      eyebrow: { en: 'UAE National Day', ar: 'عيد الاتحاد' },
      title: { en: 'Made in the Emirates.', ar: 'صُنع في الإمارات.' },
      line: { en: 'Celebrate the Union with the scents of home.', ar: 'احتفل بعيد الاتحاد بعطور الوطن.' },
      cta: { label: { en: 'Shop the edit', ar: 'تسوّق المختارات' }, href: '/gifts' },
      tab: { en: 'National Day', ar: 'عيد الاتحاد' },
    },
    announcement: { en: 'Celebrating UAE National Day', ar: 'نحتفل بعيد الاتحاد' },
    giftEdit: {
      eyebrow: { en: 'UAE National Day', ar: 'عيد الاتحاد' },
      title: { en: 'Scents of the Emirates', ar: 'عطور الإمارات' },
      line: { en: 'Perfume, oud and bakhoor, made in the UAE.', ar: 'عطور وعود وبخور، صُنعت في الإمارات.' },
      slugs: ['misk-al-khaleej', 'no-7-zabeel-eau-de-parfum-100ml', 'dukhoon-misk-al-ghazaal', 'misk-al-ghazaal-abukhalid-50ml'],
    },
  },
  {
    id: 'ramadan-2027',
    name: 'Ramadan 2027',
    start: '2027-02-01', // a week before the expected start (about 8 Feb 2027): confirm with the moon sighting
    end: '2027-03-08',
    approved: false,
    heroSlide: {
      id: 'ramadan',
      image: '/videos/hero-gifts.webp',
      video: '/videos/hero-gifts.mp4',
      focus: '50% 50%',
      eyebrow: { en: 'Ramadan Kareem', ar: 'رمضان كريم' },
      title: { en: 'Scent the evenings of Ramadan.', ar: 'عطّر ليالي رمضان.' },
      line: { en: 'Bakhoor for the gathering, oud for the night.', ar: 'البخور للمجلس، والعود للسهرة.' },
      cta: { label: { en: 'Shop the Ramadan edit', ar: 'تسوّق مختارات رمضان' }, href: '/gifts' },
      tab: { en: 'Ramadan', ar: 'رمضان' },
    },
    announcement: { en: 'Ramadan Kareem from the house of Misk Al Gazaal', ar: 'رمضان كريم من دار مسك الغزال' },
    giftEdit: {
      eyebrow: { en: 'Ramadan Kareem', ar: 'رمضان كريم' },
      title: { en: 'For the iftar table and the majlis', ar: 'لمائدة الإفطار والمجلس' },
      line: { en: 'Bakhoor, dukhoon and oud to welcome every guest.', ar: 'بخور ودخون وعود لاستقبال كل ضيف.' },
      slugs: ['al-aqeedha-from-misk-al-ghazal-best-bakhoor', 'mubakhar-fayha', 'dukhoon-misk-al-ghazaal', 'abukhalid'],
    },
  },
  {
    id: 'eid-al-fitr-2027',
    name: 'Eid al-Fitr 2027',
    start: '2027-03-09', // expected around 9–10 Mar 2027: confirm with the moon sighting
    end: '2027-03-14',
    approved: false,
    heroSlide: {
      id: 'eid',
      image: '/videos/hero-originales.webp',
      video: '/videos/hero-originales.mp4',
      focus: '50% 50%',
      eyebrow: { en: 'Eid Mubarak', ar: 'عيد مبارك' },
      title: { en: 'Gifts for Eid.', ar: 'هدايا العيد.' },
      line: { en: 'Wrapped by hand, with your message inside.', ar: 'مغلفة يدويًا، مع رسالتك بداخلها.' },
      cta: { label: { en: 'Shop Eid gifts', ar: 'تسوّق هدايا العيد' }, href: '/gifts' },
      tab: { en: 'Eid', ar: 'العيد' },
    },
    announcement: { en: 'Eid Mubarak', ar: 'عيد مبارك' },
    giftEdit: {
      eyebrow: { en: 'Eid Mubarak', ar: 'عيد مبارك' },
      title: { en: 'The Eid edit', ar: 'مختارات العيد' },
      line: { en: 'Our most-gifted scents, ready to wrap.', ar: 'أكثر عطورنا إهداءً، جاهزة للتغليف.' },
      slugs: ['originales-sultanic', 'originales-ambrato', 'the-legend-eau-de-parfum-100ml-unisex', 'misk-al-hob'],
    },
  },
  {
    id: 'mothers-day-2027',
    name: "Mother's Day 2027 (Arab world, 21 March)",
    start: '2027-03-15',
    end: '2027-03-21',
    approved: false,
    announcement: { en: "Mother's Day is 21 March: order by the 19th", ar: 'عيد الأم في 21 مارس: اطلب قبل 19 مارس' },
    giftEdit: {
      eyebrow: { en: "Mother's Day", ar: 'عيد الأم' },
      title: { en: 'For her', ar: 'لها' },
      line: { en: 'Soft florals and clean musks she will wear every day.', ar: 'زهور ناعمة ومسك نقي ترتديه كل يوم.' },
      slugs: ['pink-bouquet', 'petals', 'hob-al-banaat', 'floral-garden-eau-de-parfum-100ml-for-women'],
    },
  },
];
