import type { MetadataRoute } from 'next';
import { getProducts, categories } from '@/lib/commerce';
import { articles } from '@/data/content';
import { config } from '@/lib/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/', '/shop', '/scent-finder', '/new', '/offers', '/discovery-set', '/gift-cards', '/corporate-gifting', '/glossary', '/authenticity', '/press', '/gifts', '/our-house', '/stores', '/journal', '/faq', '/contact', '/shipping-returns',
    ...categories.map((c) => `/shop/${c}`),
    ...['gazaal', 'noorjes', 'misk-al-gazaal', 'originales'].map((l) => `/collections/${l}`),
    ...articles.map((a) => `/journal/${a.slug}`),
    ...getProducts().map((p) => `/${p.route}/${p.slug}`),
  ];
  const images = new Map(getProducts().map((p) => [`/${p.route}/${p.slug}`, p.images]));
  return paths.map((p) => ({
    url: `${config.siteUrl}${p === '/' ? '' : p}`,
    alternates: { languages: { en: `${config.siteUrl}${p === '/' ? '' : p}`, ar: `${config.siteUrl}/ar${p === '/' ? '' : p}` } },
    images: images.get(p),
  }));
}
