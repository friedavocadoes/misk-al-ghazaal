export interface DeliveryTimeWindow {id:string;label:string;labelAr:string}
export const DEFAULT_DELIVERY_TIME_WINDOWS:DeliveryTimeWindow[]=[
  {id:"anytime",label:"Any time",labelAr:"أي وقت"},
  {id:"morning",label:"Morning · 9 am–1 pm",labelAr:"صباحاً · ٩ ص–١ م"},
  {id:"afternoon",label:"Afternoon · 1–5 pm",labelAr:"بعد الظهر · ١–٥ م"},
  {id:"evening",label:"Evening · 5–9 pm",labelAr:"مساءً · ٥–٩ م"},
];
export function normalizeDeliveryWindows(raw:unknown):DeliveryTimeWindow[]{
  if(!Array.isArray(raw))return DEFAULT_DELIVERY_TIME_WINDOWS;
  const seen=new Set<string>();
  return raw.slice(0,10).flatMap(row=>{
    if(!row||typeof row!=="object")return [];
    const {id,label,labelAr}=row as Record<string,unknown>;
    if(typeof id!=="string"||!/^[a-z0-9-]{1,50}$/.test(id)||seen.has(id)||typeof label!=="string"||!label.trim()||label.length>80)return [];
    seen.add(id);return [{id,label:label.trim(),labelAr:typeof labelAr==="string"?labelAr.trim().slice(0,80):""}];
  });
}
export function parseDeliveryWindowLines(value:string){
  const rows=value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{const [id,label,labelAr="",...extra]=line.split("|").map(s=>s.trim());if(extra.length)throw Error("Use id | English label | Arabic label for each delivery time.");return {id,label,labelAr};});
  const valid=normalizeDeliveryWindows(rows);
  if(rows.length!==valid.length)throw Error("Use up to 10 delivery times with unique lowercase IDs and labels up to 80 characters.");
  return valid;
}
export function readCheckoutPreferences(body:Record<string,unknown>,windows:DeliveryTimeWindow[],giftsEnabled:boolean){
  const id=typeof body.delivery_time_window==="string"?body.delivery_time_window:"";
  const window=windows.find(w=>w.id===id);
  if(id&&!window)throw Error("delivery:time_unavailable");
  const gift=body.is_gift===true;
  if(gift&&!giftsEnabled)throw Error("delivery:gift_unavailable");
  const message=typeof body.gift_message==="string"?body.gift_message.trim():"";
  if(gift&&message.length>240)throw Error("Gift message must be 240 characters or less.");
  return {delivery_time_window:window?.id??null,delivery_time_label:window?.label??null,delivery_time_label_ar:window?.labelAr||null,is_gift:gift,gift_message:gift&&message?message:null,gift_hide_prices:gift&&body.gift_hide_prices===true};
}
