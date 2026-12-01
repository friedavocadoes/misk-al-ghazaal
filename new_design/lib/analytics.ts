'use client';
import type { Product, CartLine } from './commerce/types';
import { getProduct } from './commerce';

/**
 * E-commerce tracking (GA4 events, mirrored to Meta, TikTok and Snap pixels).
 * IDs come from env vars; with none set, nothing loads and nothing is sent.
 * Scripts load only after the visitor accepts cookies (see components/analytics.tsx).
 */
export const analyticsIds = {
  ga4: process.env.NEXT_PUBLIC_GA4_ID ?? '',
  meta: process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '',
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ?? '',
  snap: process.env.NEXT_PUBLIC_SNAP_PIXEL_ID ?? '',
};

export const CONSENT_KEY = 'mag-consent';
export const CONSENT_EVENT = 'mag:consent';

export function hasConsent(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'all';
  } catch {
    return false;
  }
}

type Item = { item_id: string; item_name: string; item_category: string; item_brand: string; price: number; quantity: number };
type W = Window & {
  dataLayer?: unknown[];
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
  ttq?: { track: (e: string, p?: unknown) => void };
  snaptr?: (...a: unknown[]) => void;
};

export function toItem(p: Product, quantity = 1): Item {
  return { item_id: p.slug, item_name: p.name, item_category: p.category, item_brand: 'Misk Al Gazaal', price: p.price, quantity };
}
export function linesToItems(lines: CartLine[]): Item[] {
  return lines.flatMap((l) => {
    const p = getProduct(l.slug);
    return p ? [toItem(p, l.qty)] : [];
  });
}

type GaEvent = 'view_item' | 'view_item_list' | 'add_to_cart' | 'view_cart' | 'begin_checkout' | 'purchase' | 'search';
const META: Partial<Record<GaEvent, string>> = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', search: 'Search' };
const TIKTOK: Partial<Record<GaEvent, string>> = { view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'CompletePayment', search: 'Search' };
const SNAP: Partial<Record<GaEvent, string>> = { view_item: 'VIEW_CONTENT', add_to_cart: 'ADD_CART', begin_checkout: 'START_CHECKOUT', purchase: 'PURCHASE', search: 'SEARCH' };

/** Send one e-commerce event. Safe to call anywhere; does nothing on the server or without consent. */
export function track(event: GaEvent, params: { items?: Item[]; value?: number; transaction_id?: string; search_term?: string } = {}) {
  if (typeof window === 'undefined') return;
  const w = window as W;
  const value = params.value ?? params.items?.reduce((s, i) => s + i.price * i.quantity, 0);
  const payload = { currency: 'AED', ...params, ...(value !== undefined ? { value } : {}) };
  // Always recorded locally in the dataLayer (no network); GA4 reads it once loaded.
  (w.dataLayer ??= []).push({ event, ecommerce: payload });
  if (!hasConsent()) return;
  w.gtag?.('event', event, payload);
  const ids = params.items?.map((i) => i.item_id);
  if (META[event]) w.fbq?.('track', META[event], { content_ids: ids, content_type: 'product', value, currency: 'AED' });
  if (TIKTOK[event]) w.ttq?.track(TIKTOK[event]!, { contents: params.items?.map((i) => ({ content_id: i.item_id, quantity: i.quantity, price: i.price })), value, currency: 'AED' });
  if (SNAP[event]) w.snaptr?.('track', SNAP[event], { item_ids: ids, price: value, currency: 'AED', transaction_id: params.transaction_id });
}
