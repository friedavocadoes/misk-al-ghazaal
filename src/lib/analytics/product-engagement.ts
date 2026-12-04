/** Route-bound reading time rides the existing analytics heartbeat, never scroll frames. */
let viewed:{slug:string;path:string;since:number}|null=null;
export function beginProductEngagement(slug:string,path:string,now=Date.now()) {
  viewed={slug,path,since:now};
}
export function productEngagementHeartbeat(path:string,seconds:number,now=Date.now()) {
  if(!viewed||viewed.path!==path)return {};
  const active=Math.min(30,Math.max(0,Math.floor(seconds)),Math.max(0,Math.floor((now-viewed.since)/1000)));
  return active>0?{product_id:viewed.slug,product_active_seconds:active}:{};
}
export function heartbeatProduct(body:Record<string,unknown>):{slug:string;seconds:number}|null {
  if(body.event_type!=="heartbeat"||typeof body.product_id!=="string"||!body.product_id||body.product_id.length>100)return null;
  if(typeof body.product_active_seconds!=="number"||!Number.isFinite(body.product_active_seconds))return null;
  const path=typeof body.page_path==="string"?body.page_path.split(/[?#]/)[0]:"";
  const match=/^\/(?:ar\/|en\/)?(?:product|originales)\/([^/]+)\/?$/.exec(path);
  if(!match||match[1]!==body.product_id)return null;
  const seconds=Math.min(30,Math.max(0,Math.floor(body.product_active_seconds)));
  return seconds?{slug:body.product_id,seconds}:null;
}
