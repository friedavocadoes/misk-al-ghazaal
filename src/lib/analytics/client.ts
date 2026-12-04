"use client";

import { privateOrderPath, attributionCookie, attributionFromUrl, uuid, type AnalyticsEventType, type EventInput } from "./shared";
import { browserPrivacyChoice } from "./consent-client";
import { rememberPurchase } from "./survey-memory";
import {beginProductEngagement} from "./product-engagement";

let lastRoute = "";
let recentEvent = "";
let recentAt = 0;
let viewedProduct: EventInput | null = null;
let refreshedSession = "";
let refreshedAt = 0;
export function lastViewedProduct(){ return viewedProduct; }
export const cookieValue = (name: string) => {
  try { return document.cookie.split("; ").find(s=>s.startsWith(name+"="))?.slice(name.length+1) ?? ""; } catch { return ""; }
};
function setCookie(name: string,value: string,age: number) {
  document.cookie = `${name}=${value}; Path=/; Max-Age=${age}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}
export function ensureAnalyticsIdentity(): string {
  if (browserPrivacyChoice() === "essential") return "";
  // Cookie access is synchronous. Take one snapshot and refresh the session at
  // most once a minute, rather than re-reading/writing it for every event.
  const values = new Map(document.cookie.split("; ").map(entry => {
    const at = entry.indexOf("="); return [entry.slice(0,at),entry.slice(at+1)];
  }));
  let sid = values.get("_as_id") ?? "";
  if (!uuid(values.get("_av_id"))) setCookie("_av_id",crypto.randomUUID(),31536000);
  if (!uuid(sid)) sid=crypto.randomUUID();
  const now = Date.now();
  if (sid !== refreshedSession || now-refreshedAt >= 60000) {
    setCookie("_as_id",sid,1800); refreshedSession=sid; refreshedAt=now;
  }
  // Fallback for cached pages / cookies expiring during a long SPA visit.
  if (!values.get("_utm_first") || !values.get("_utm_last")) {
    const touch = encodeURIComponent(attributionCookie(attributionFromUrl(new URL(location.href),document.referrer)));
    if (!values.get("_utm_first")) setCookie("_utm_first",touch,31536000);
    if (!values.get("_utm_last")) setCookie("_utm_last",touch,2592000);
  }
  return sid;
}
function clientBot() { return navigator.webdriver === true; }
export function trackEvent(type: AnalyticsEventType | "heartbeat",data: EventInput & {active_seconds?:number;product_active_seconds?:number} = {}) {
  try {
    if(privateOrderPath(location.pathname))return;
    if (/^\/(admin|auth|api)(\/|$)/.test(location.pathname)) return;
    if (!ensureAnalyticsIdentity()) return;
    const payload = JSON.stringify({ ...data,id:crypto.randomUUID(),event_type:type,page_path:location.pathname,client_bot_detected:clientBot() });
    if (!navigator.sendBeacon?.("/api/analytics/collect",new Blob([payload],{type:"application/json"}))) {
      void fetch("/api/analytics/collect",{method:"POST",body:payload,headers:{"Content-Type":"application/json"},keepalive:true}).catch(()=>{});
    }
    if (type === "purchase") {
      sessionStorage.setItem(`analytics-purchased:${cookieValue("_as_id")}`,"1");
      window.dispatchEvent(new Event("analytics-purchased"));
    }
  } catch { /* analytics must never break an action */ }
}
export function trackRoute(path: string) {
  if (browserPrivacyChoice() === "essential") return;
  const key = `${ensureAnalyticsIdentity()}:${path}`;
  if (key === lastRoute) return;
  lastRoute=key; trackEvent("page_view");
  if (/^\/(?:ar\/)?checkout\/?$/.test(path.split("?")[0])) trackEvent("checkout_started");
}
export function trackProduct(data: EventInput) {
  if (browserPrivacyChoice() === "essential") return;
  viewedProduct=data;
  if(data.product_id)beginProductEngagement(data.product_id,location.pathname);
  const key = `${cookieValue("_as_id")}:${location.pathname}:${data.product_id}`;
  if (key === recentEvent && Date.now()-recentAt<1000) return;
  recentEvent=key; recentAt=Date.now(); trackEvent("product_view",data);
}
export function markPurchase(orderId: string) {
  // UI suppression only. Revenue is recorded by the checkout server, not this call.
  if (browserPrivacyChoice() === "essential") return;
  rememberPurchase();
  try { ensureAnalyticsIdentity();sessionStorage.setItem(`analytics-purchased:${cookieValue("_as_id")}`,orderId); } catch {}
  // Storage denial must never prevent the currently open survey from closing.
  try{window.dispatchEvent(new Event("analytics-purchased"));}catch{}
}
