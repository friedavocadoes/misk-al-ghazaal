/** Redirects from the current site (build prompt, section 15). Product URLs are unchanged. */
const map = [
  ['/collections', '/shop'],
  ['/collection/all', '/shop'],
  ['/collection/best-sellers', '/shop?sort=best-selling'],
  ['/collection/new-arrivals', '/shop?sort=newest'],
  ['/pages/new-arrivals', '/shop?sort=newest'],
  ['/collection/for-her', '/shop?gender=women'],
  ['/pages/women', '/shop?gender=women'],
  ['/collection/for-him', '/shop?gender=men'],
  ['/collection/arabic-fragrance', '/shop/oud'],
  ['/collection/fresh-fragrance', '/shop/perfumes'],
  ['/collection/dukhoon', '/shop/bakhoor'],
  ['/collection/mubakhar', '/shop/bakhoor'],
  ['/collection/ramadan-bakhoor-sale', '/shop/bakhoor'],
  ['/collection/misk-al-ghazaal', '/collections/misk-al-gazaal'],
  ['/shop/musk', '/shop/perfumes'],
  ['/originales', '/collections/originales'],
  ['/pages/brands', '/our-house'],
  ['/pages/about', '/our-house'],
  ['/pages/ramadan-offer', '/gifts'],
  ['/pages/contact', '/contact'],
  ['/private-label', '/contact?topic=business'],
  ['/pages/wholesale', '/contact?topic=business'],
  ['/pages/faq', '/faq'],
  ['/pages/terms', '/legal/terms'],
  ['/locate-us', '/stores'],
  ['/posts', '/journal'],
  ['/posts/journal/:slug', '/journal/:slug'],
  ['/find-your-scent', '/shop'],
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // A production build can go to its own folder (NEXT_DIST_DIR=build) so it never clashes with a running dev server.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'www.miskalghazaalperfumes.com' },
      { protocol: 'https', hostname: 'wktlhknznnkbdmjfqicz.supabase.co' },
    ],
  },
  async redirects() {
    return map.flatMap(([from, to]) => [
      { source: from, destination: to, permanent: true },
      { source: `/ar${from}`, destination: `/ar${to}`, permanent: true },
    ]);
  },
};

export default nextConfig;
