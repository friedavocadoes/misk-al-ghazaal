export type SampleTier = { min_subtotal: number; allowance: number };
export function sampleAllowance(tiers: SampleTier[], subtotal: number) {
  const sorted = [...tiers].sort((a, b) => a.min_subtotal - b.min_subtotal);
  const count = Math.max(
    0,
    ...sorted.filter((t) => t.min_subtotal <= subtotal).map((t) => t.allowance),
  );
  const next = sorted.find(
    (t) => t.min_subtotal > subtotal && t.allowance > count,
  );
  return {
    count,
    next,
    remaining: next ? Math.max(0, Math.round((next.min_subtotal - subtotal)*100)/100) : 0,
  };
}
export function readSamples(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem("misk-samples") || "[]");
    return Array.isArray(v) ? [...new Set(v.filter((x):x is string => typeof x === "string"))].slice(0,50) : [];
  } catch {
    return [];
  }
}
export function sampleBasketKey(lines:{productSlug:string;variantId?:string;qty:number}[],subtotal:number) {
  return JSON.stringify([Math.round(subtotal*100),lines.map(l=>[l.productSlug,l.variantId??"",l.qty]).sort((a,b)=>String(a).localeCompare(String(b)))]);
}
