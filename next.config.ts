import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Keep this standalone app and its development watcher rooted in this checkout.
  turbopack: { root: __dirname },
  experimental: {
    cpus: 2,
    serverActions: { bodySizeLimit: "2mb" },
    // Bound simultaneous catalog reads while prerendering the bilingual store.
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 100,
  },
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: {
    "/*": ["./public/media-derived/manifest.json"],
    "/api/admin/hero-video": ["./node_modules/ffmpeg-static/**/*"],
  },
  async headers() {
    const headers = [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" },
      { key: "Cache-Control", value: "private, no-store" },
    ];
    return [
      { source: "/media-derived/:file.webp", headers: [{key:"Cache-Control",value:"public, max-age=31536000, immutable"}] },
      { source: "/preferences/:path*", headers },
      { source: "/:locale(en|ar)/preferences/:path*", headers },
      { source: "/orders/:path*", headers },
      { source: "/:locale(en|ar)/orders/:path*", headers },
    ];
  },
  images: {
    // Supabase Storage public URLs (product + banner uploads).
    // Local /products/* + /banners/* keep working with zero config.
    remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }],
    unoptimized: true,
  },
};

export default withNextIntl(nextConfig);
