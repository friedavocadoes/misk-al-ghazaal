import type { MetadataRoute } from 'next';
import { config } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/checkout', '/bag', '/wishlist', '/account', '/track', '/returns', '/email-preferences', '/search', '/compare', '/ar/checkout', '/ar/bag', '/ar/wishlist', '/ar/account', '/ar/track', '/ar/returns', '/ar/email-preferences', '/ar/search', '/ar/compare'] },
    sitemap: `${config.siteUrl}/sitemap.xml`,
  };
}
