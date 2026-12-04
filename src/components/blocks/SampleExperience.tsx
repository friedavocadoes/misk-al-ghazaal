"use client";
import {createContext,useContext,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {usePathname} from "next/navigation";
import {Check,Gift,Plus} from "lucide-react";
import {Dialog,DialogContent,DialogDescription,DialogTitle} from "@/components/ui/dialog";
import Image from "@/components/ui/storefront-image";
import {Link} from "@/i18n/navigation";
import {useCart} from "@/lib/cart";
import {registerCartChangeGuard} from "@/lib/cart-change-guard";
import {readSamples,sampleAllowance,sampleBasketKey,type SampleTier} from "@/lib/sample-tiers";
import type {CartItem} from "@/lib/types";
import {useCatalog} from "@/features/design/components/runtime";
import {useLocale} from "@/features/design/components/providers";
import {formatAED} from "@/lib/utils";

type Sample={id:string;name:string;image:string;notes:string;category_id:string|null};
type Data={samples:Sample[];tiers:SampleTier[];categories:{id:string;name:string}[]};
let request:Promise<Data>|undefined;
let requestExpires=0;
function load(){
  if(Date.now()>=requestExpires)request=undefined;
  if(!request){
    requestExpires=Date.now()+60_000;
    request=fetch("/api/samples",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error("Samples unavailable");return r.json() as Promise<Data>;}).catch(e=>{request=undefined;throw e;});
  }
  return request;
}
async function subtotalFor(lines:CartItem[],signal?:AbortSignal){
  if(!lines.length)return 0;
  const response=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lines:lines.map(l=>({slug:l.productSlug,variantId:l.variantId,qty:l.qty}))}),signal});
  const data=await response.json();
  if(!response.ok||!Number.isFinite(data.quote?.subtotal))throw Error("Could not check sample eligibility. Please try again.");
  return Number(data.quote.subtotal);
}
const Samples=createContext<{chosen:Sample[];open:()=>void;available:boolean}|null>(null);
const SELECTION_KEY="misk-sample-selection-basket";
export function SampleExperience({children}:{children:ReactNode}){
  const {lines,add,checkoutReady}=useCart();
  const {products}=useCatalog();
  const {locale}=useLocale();const ar=locale==="ar";
  const path=usePathname();const checkout=/\/(?:checkout)\/?$/.test(path);
  const [data,setData]=useState<Data|null>(null),[selected,setSelected]=useState<string[]>([]);
  const [open,setOpen]=useState(false),[error,setError]=useState("");
  const [priced,setPriced]=useState<{key:string;subtotal:number}|null>(null);
  const [attempt,setAttempt]=useState(0),[category,setCategory]=useState("");
  const [warning,setWarning]=useState<{count:number;commit:()=>void}|null>(null);
  const [checking,setChecking]=useState(false);
  const initiated=useRef(false),latest=useRef(lines),guardSequence=useRef(0);
  useLayoutEffect(()=>{latest.current=lines;},[lines]);
  const lineKey=JSON.stringify(lines);
  useEffect(()=>{
    const sync=()=>setSelected(readSamples());sync();
    window.addEventListener("samples-change",sync);window.addEventListener("storage",sync);
    return()=>{window.removeEventListener("samples-change",sync);window.removeEventListener("storage",sync);};
  },[]);
  useEffect(()=>{
    if(!checkout&&!selected.length)return;
    let live=true;load().then(d=>{if(live){setData(d);setError("");}}).catch(()=>{if(live)setError(ar?"تعذر تحميل العينات. حاول مجدداً.":"We couldn’t load the samples. Please try again.");});
    return()=>{live=false;};
  },[checkout,selected.length,attempt,ar]);
  useEffect(()=>{
    if(!checkout||!checkoutReady)return;
    const abort=new AbortController();
    subtotalFor(lines,abort.signal).then(subtotal=>setPriced({key:lineKey,subtotal})).catch(()=>{if(!abort.signal.aborted)setError(ar?"تعذر التحقق من قيمة الطلب.":"We couldn’t check your order value. Please try again.");});
    return()=>abort.abort();
  },[checkout,checkoutReady,lines,lineKey,attempt,ar]); // Prices come from the same server calculator used by checkout.
  const ready=!!priced&&priced.key===lineKey;
  const subtotal=priced?.subtotal??0;
  const allowance=sampleAllowance(data?.tiers??[],subtotal);
  const fingerprint=sampleBasketKey(lines,subtotal);
  const save=useCallback((ids:string[],key?:string)=>{
    setSelected(ids);
    try{localStorage.setItem("misk-samples",JSON.stringify(ids));if(key)localStorage.setItem(SELECTION_KEY,key);else localStorage.removeItem(SELECTION_KEY);window.dispatchEvent(new Event("samples-change"));}catch{/* Private browsing may disable storage; selection still works for this view. */}
  },[]);
  useEffect(()=>{
    if(!checkout){initiated.current=false;return;}
    if(!checkoutReady||!ready||!data||initiated.current)return;
    initiated.current=true;
    if(!data.tiers.length)return;
    const ids=readSamples();const valid=ids.filter(id=>data.samples.some(s=>s.id===id)).slice(0,allowance.count);
    let saved="";try{saved=localStorage.getItem(SELECTION_KEY)??"";}catch{}
    queueMicrotask(()=>{
      if(valid.length!==ids.length)save(valid);
      if(!valid.length||valid.length!==ids.length||saved!==fingerprint)setOpen(true);
    });
  },[checkout,checkoutReady,ready,data,fingerprint,allowance.count,save]);
  useEffect(()=>registerCartChangeGuard((next,commit)=>{
    const ids=readSamples();if(!ids.length){commit();return;}
    const sequence=++guardSequence.current;const before=JSON.stringify(latest.current);
    setChecking(true);setError("");
    Promise.all([load(),subtotalFor(next)]).then(([current,total])=>{
      if(sequence!==guardSequence.current||before!==JSON.stringify(latest.current))return;
      setData(current);
      const count=sampleAllowance(current.tiers,total).count;
      const currentIds=readSamples();
      if(currentIds.length<=count){commit();return;}
      setWarning({count,commit:()=>{if(before!==JSON.stringify(latest.current))return;save(readSamples().slice(0,count));commit();}});
    }).catch(()=>{setError(ar?"تعذر التحقق من العينات؛ لم تتغير السلة. حاول مجدداً.":"We couldn’t check your samples, so your bag hasn’t changed. Please try again.");}).finally(()=>{if(sequence===guardSequence.current)setChecking(false);});
  }),[ar,save]);
  const chosen=useMemo(()=>selected.flatMap(id=>data?.samples.find(s=>s.id===id)??[]),[data,selected]);
  const upsells=allowance.count?[]:products.filter(p=>p.inStock&&p.category==="perfumes"&&Math.round(p.price*100)>Math.round(allowance.remaining*100)&&(!lines.find(l=>l.productSlug===p.slug&&l.variantId===p.variantId)||lines.find(l=>l.productSlug===p.slug&&l.variantId===p.variantId)!.qty<20)).slice(0,4);
  function toggle(id:string){if(!ready)return;save(selected.includes(id)?selected.filter(x=>x!==id):selected.length<allowance.count?[...selected,id]:selected,fingerprint);}
  return <Samples.Provider value={{chosen,open:()=>setOpen(true),available:!!data?.tiers.length}}>{children}
    {(checking||error&&!open)&&<div className="sample-status" role="status">{checking?(ar?"جارٍ التحقق من العينات…":"Checking your sample allowance…"):error}</div>}
    <Dialog open={open&&checkout} onOpenChange={setOpen}><DialogContent className="sample-dialog" overlayClassName="sample-dialog-overlay" data-lenis-prevent dir={ar?"rtl":"ltr"}>
      <div className="sample-dialog-heading"><span className="sample-dialog-seal"><Gift size={22}/></span><p className="eyebrow">{ar?"هدية من الدار":"A little gift from the maison"}</p>
      <DialogTitle>{ar?"اكتشف عطرك القادم":"Meet your next favourite"}</DialogTitle>
      <DialogDescription>{ready&&data?(allowance.count?(ar?`اختر حتى ${allowance.count} عينات مجانية مع طلبك.`:`Choose up to ${allowance.count} complimentary ${allowance.count===1?"sample":"samples"} with your order.`):(ar?`أضف ${formatAED(allowance.remaining)} لتحصل على عينة مجانية.`:`Add ${formatAED(allowance.remaining)} to your bag for your first complimentary sample.`)):(ar?"جارٍ التحقق من هديتك…":"Finding the little extras for your order…")}</DialogDescription></div>
      {data&&ready&&allowance.next&&<p className="sample-next-tier">{ar?`أضف ${formatAED(allowance.remaining)} لتحصل على ${allowance.next.allowance-allowance.count} عينات إضافية.`:`Spend ${formatAED(allowance.remaining)} more for ${allowance.next.allowance-allowance.count} ${allowance.count?"more ":""}complimentary ${allowance.next.allowance-allowance.count===1?"sample":"samples"}.`} <Link href="/shop" onClick={()=>setOpen(false)}>{ar?"تسوق العطور":"Explore the collection"} ↗</Link></p>}
      {error&&<p role="alert">{error} <button type="button" onClick={()=>{setError("");setAttempt(n=>n+1);}}>{ar?"حاول مجدداً":"Try again"}</button></p>}
      {!ready&&!error&&<div className="sample-loading" aria-busy="true">{ar?"لحظة من فضلك…":"One moment…"}</div>}
      {ready&&!!allowance.count&&data&&<>
        <div className="sample-selection-bar"><span aria-live="polite">{ar?`${selected.length} من ${allowance.count} مختارة`:`${selected.length} of ${allowance.count} selected`}</span><select aria-label={ar?"فئة العينة":"Sample category"} value={category} onChange={e=>setCategory(e.target.value)}><option value="">{ar?"جميع العطور":"All scents"}</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="sample-choice-grid">{data.samples.filter(s=>!category||s.category_id===category).map(s=><button type="button" key={s.id} className={`sample-choice ${selected.includes(s.id)?"is-selected":""}`} aria-pressed={selected.includes(s.id)} disabled={!selected.includes(s.id)&&selected.length>=allowance.count} onClick={()=>toggle(s.id)}>{s.image&&<Image src={s.image} alt="" width={96} height={112} sizes="96px"/>}<span><strong>{s.name}</strong>{s.notes&&<small>{s.notes}</small>}<small>{ar?"مجاني":"Complimentary"}</small></span><span className="sample-check">{selected.includes(s.id)?<Check size={16}/>:<Plus size={16}/>}</span></button>)}</div>
        {!data.samples.length&&<p>{ar?"العينات غير متاحة حالياً. يمكنك متابعة طلبك.":"Samples are currently unavailable. You can continue with your order."}</p>}
      </>}
      {ready&&!allowance.count&&!!upsells.length&&<div className="sample-upsells"><h3>{ar?"عطورنا الأكثر طلباً":"A few maison favourites"}</h3><div>{upsells.map(p=><article key={p.id}>{p.images[0]&&<Image src={p.images[0]} alt="" width={100} height={120} sizes="100px"/>}<strong>{p.name}</strong><span>{formatAED(p.price)}</span><button className="btn btn-secondary" type="button" onClick={()=>add({productSlug:p.slug,variantId:p.variantId,qty:1})}>{ar?"أضف إلى السلة":"Add to bag"} <Plus size={14}/></button></article>)}</div></div>}
      <div className="sample-dialog-footer"><button className="btn btn-primary" type="button" onClick={()=>setOpen(false)}>{ar?"متابعة الطلب":"Continue with my order"}</button><Link href="/shop" onClick={()=>setOpen(false)}>{ar?"متابعة التسوق":"Keep exploring"} ↗</Link></div>
    </DialogContent></Dialog>
    <Dialog open={!!warning} onOpenChange={value=>{if(!value)setWarning(null);}}><DialogContent className="sample-dialog sample-warning" overlayClassName="sample-dialog-overlay" dir={ar?"rtl":"ltr"}><DialogTitle>{ar?"ستتغير عيناتك المجانية":"Your complimentary samples will change"}</DialogTitle><DialogDescription>{ar?`ستسمح قيمة الطلب الجديدة بـ ${warning?.count??0} عينات. سيتم حذف ${Math.max(0,selected.length-(warning?.count??0))} من العينات المختارة إذا تابعت.`:`The new order value allows ${warning?.count??0} ${warning?.count===1?"sample":"samples"}. Continuing will remove ${Math.max(0,selected.length-(warning?.count??0))} of your selected samples.`}</DialogDescription><div className="sample-dialog-footer"><button className="btn btn-primary" type="button" onClick={()=>setWarning(null)}>{ar?"احتفظ بسلتي":"Keep my bag"}</button><button className="btn btn-secondary" type="button" onClick={()=>{warning?.commit();setWarning(null);}}>{ar?"تأكيد التغيير":"Continue with change"}</button></div></DialogContent></Dialog>
  </Samples.Provider>;
}
export function SelectedSampleRows(){
  const ctx=useContext(Samples);const {locale}=useLocale();
  return <>{ctx?.chosen.map(s=><li className="checkout-sample-row" key={s.id}>{s.image&&<Image src={s.image} alt="" width={40} height={48} sizes="40px"/>}<span><strong>{s.name}</strong><small>{locale==="ar"?"عينة مجانية":"Complimentary sample"}</small></span><span>AED 0</span></li>)}</>;
}
export function EditSamples(){const ctx=useContext(Samples);const {locale}=useLocale();return ctx?.available?<button className="checkout-samples-edit" type="button" onClick={ctx.open}><Gift size={15}/>{locale==="ar"?"اختيار العينات أو تعديلها":"Choose or edit your samples"} ↗</button>:null;}
