'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { analyticsIds, hasConsent, CONSENT_EVENT, track, toItem } from '@/lib/analytics';
import type { Product } from '@/lib/commerce/types';

type W = Window & Record<string, unknown> & { dataLayer?: unknown[] };

function addScript(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** Load the vendor scripts once, after consent. Each loader is the vendor's standard snippet, reduced. */
function load() {
  const w = window as unknown as W;
  if (w.__magAnalytics) return;
  w.__magAnalytics = true;
  const { ga4, meta, tiktok, snap } = analyticsIds;
  if (ga4) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      (w.dataLayer as unknown[]).push(arguments);
    };
    (w.gtag as (...a: unknown[]) => void)('js', new Date());
    (w.gtag as (...a: unknown[]) => void)('config', ga4, { currency: 'AED' });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
  }
  if (meta) {
    const f = (w.fbq = function fbq(...a: unknown[]) {
      (f as unknown as { q: unknown[] }).q.push(a);
    }) as unknown as { q: unknown[] };
    f.q = [];
    (w.fbq as (...a: unknown[]) => void)('init', meta);
    (w.fbq as (...a: unknown[]) => void)('track', 'PageView');
    addScript('https://connect.facebook.net/en_US/fbevents.js');
  }
  if (tiktok) {
    const q: unknown[] = [];
    w.ttq = { _q: q, track: (...a: unknown[]) => q.push(['track', ...a]), page: () => q.push(['page']) };
    addScript(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${tiktok}&lib=ttq`);
  }
  if (snap) {
    const s = (w.snaptr = function snaptr(...a: unknown[]) {
      (s as unknown as { queue: unknown[] }).queue.push(a);
    }) as unknown as { queue: unknown[] };
    s.queue = [];
    (w.snaptr as (...a: unknown[]) => void)('init', snap);
    addScript('https://sc-static.net/scevent.min.js');
  }
}

/** Mounted once in the layout: loads scripts when consent exists or is given, and records page views. */
export function Analytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (hasConsent()) load();
    const onConsent = () => hasConsent() && load();
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);
  useEffect(() => {
    if (!hasConsent()) return;
    const w = window as unknown as W;
    (w.gtag as ((...a: unknown[]) => void) | undefined)?.('event', 'page_view', { page_path: pathname });
    (w.ttq as { page?: () => void } | undefined)?.page?.();
    (w.snaptr as ((...a: unknown[]) => void) | undefined)?.('track', 'PAGE_VIEW');
  }, [pathname]);
  return null;
}

/** Drop into a server page to send view_item for that product. */
export function TrackViewItem({ product }: { product: Product }) {
  useEffect(() => {
    track('view_item', { items: [toItem(product)] });
  }, [product]);
  return null;
}
