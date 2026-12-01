/**
 * DEVELOPMENT-ONLY sample data for the account, tracking, returns, gift card and store pages.
 * Used only when config.showDrafts is true (never in production builds). Replace with the backend.
 *
 * Try it: track MAG-104233 with mobile 50 123 4567; gift card MAG-GIFT-2026.
 */
import type { Locale } from '@/lib/i18n';

export type OrderStatus = 'placed' | 'confirmed' | 'prepared' | 'out' | 'delivered' | 'cancelled';
export interface AccountOrder {
  id: string;
  phone: string; // 9 digits after +971
  createdAt: string;
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
  eta?: string;
  courier?: string;
  lines: { slug: string; qty: number; price: number }[];
  total: number;
  address: string;
  payment: string;
}

export const demoOrders: AccountOrder[] = [
  {
    id: 'MAG-104233', phone: '501234567', createdAt: '2026-11-22T10:12:00+04:00', status: 'out',
    history: [
      { status: 'placed', at: '2026-11-22T10:12:00+04:00' },
      { status: 'confirmed', at: '2026-11-22T10:40:00+04:00' },
      { status: 'prepared', at: '2026-11-23T09:05:00+04:00' },
      { status: 'out', at: '2026-11-24T08:30:00+04:00' },
    ],
    eta: '2026-11-24', courier: 'Aramex',
    lines: [
      { slug: 'the-legend-eau-de-parfum-100ml-unisex', qty: 1, price: 68 },
      { slug: 'al-aqeedha-from-misk-al-ghazal-best-bakhoor', qty: 1, price: 176 },
    ],
    total: 244, address: 'Villa 12, Al Wasl Road, Jumeirah, Dubai', payment: 'Tabby',
  },
  {
    id: 'MAG-103871', phone: '501234567', createdAt: '2026-10-30T19:44:00+04:00', status: 'delivered',
    history: [
      { status: 'placed', at: '2026-10-30T19:44:00+04:00' },
      { status: 'confirmed', at: '2026-10-30T20:02:00+04:00' },
      { status: 'prepared', at: '2026-10-31T11:15:00+04:00' },
      { status: 'out', at: '2026-11-01T09:00:00+04:00' },
      { status: 'delivered', at: '2026-11-01T15:22:00+04:00' },
    ],
    courier: 'Aramex',
    lines: [{ slug: 'originales-sultanic', qty: 1, price: 200 }],
    total: 200, address: 'Villa 12, Al Wasl Road, Jumeirah, Dubai', payment: 'Card',
  },
];

export const demoGiftCards: Record<string, number> = { 'MAG-GIFT-2026': 250 };

export interface DemoStore {
  slug: string;
  name: Record<Locale, string>;
  address: Record<Locale, string>;
  /** Opening hours [Sat–Thu, Fri]; leave empty until confirmed and the hours block is hidden. */
  hours?: [string, string];
  phone: string;
  mapUrl: string;
}
/** Sample store so the store detail page can be reviewed. Not a real location. */
export const demoStores: DemoStore[] = [
  {
    slug: 'sample-store',
    name: { en: 'Sample store (demo)', ar: 'متجر تجريبي' },
    address: { en: 'Store address goes here, Dubai', ar: 'عنوان المتجر هنا، دبي' },
    hours: ['10:00 – 22:00', '14:00 – 22:00'],
    phone: '+971 4 000 0000',
    mapUrl: 'https://maps.google.com',
  },
];
