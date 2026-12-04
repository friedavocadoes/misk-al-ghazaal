/** Shared ordering for the storefront and its admin preview. Lower weights appear first. */
export interface RankingInput {
  sortRank?:number|null; isBestSeller?:boolean|null; demandScore?:number|null;
  salesCount?:number|null; createdAt?:string|null;
}
export function productRankWeight(p:RankingInput) {
  return (p.sortRank??0)-(p.isBestSeller?5000:0)-(p.demandScore??0)*10-(p.salesCount??0);
}
export function compareProductRank(a:RankingInput,b:RankingInput) {
  return productRankWeight(a)-productRankWeight(b)||(b.createdAt??"").localeCompare(a.createdAt??"");
}
export const ADMIN_PRODUCT_SORTS=[
  ["rank","Storefront ranking"],["demand","Customer demand · highest first"],
  ["sales","Sales · highest first"],["newest","Newest first"],
  ["name","Name · A–Z"],["manual","Manual ranking adjustment"],
] as const;
interface AdminRankingRow {
  slug:string;title:string;sort?:number|null;is_best_seller?:boolean|null;
  demand_score?:number|null;sales_count?:number|null;created_at?:string|null;
}
export function sortAdminProducts<T extends AdminRankingRow>(products:T[],sort:string):T[] {
  const ranked=(p:T):RankingInput=>({sortRank:p.sort,isBestSeller:p.is_best_seller,demandScore:p.demand_score,salesCount:p.sales_count,createdAt:p.created_at});
  return [...products].sort((a,b)=>{
    const fallback=()=>compareProductRank(ranked(a),ranked(b))||a.slug.localeCompare(b.slug);
    if(sort==="demand")return Number(b.demand_score??0)-Number(a.demand_score??0)||fallback();
    if(sort==="sales")return Number(b.sales_count??0)-Number(a.sales_count??0)||fallback();
    if(sort==="newest")return (b.created_at??"").localeCompare(a.created_at??"")||fallback();
    if(sort==="name")return a.title.localeCompare(b.title)||fallback();
    if(sort==="manual")return Number(a.sort??0)-Number(b.sort??0)||fallback();
    return fallback();
  });
}
