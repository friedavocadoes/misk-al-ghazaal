"use client";
import {useEffect,useState} from "react";
import {useLocale} from "./providers";
export function OriginalesHint(){
 const {locale}=useLocale();const [hint,setHint]=useState<{x:number;y:number}|null>(null);
 useEffect(()=>{
  const show=(event:Event)=>{const anchor=(event.target as Element)?.closest?.("a[href]");if(!(anchor instanceof HTMLAnchorElement))return;
   const capsule=/^\/(?:ar\/|en\/)?(?:originales(?:\/|$)|collections?\/originales(?:\/|$))/.test(new URL(anchor.href).pathname);
   if(!capsule){setHint(null);return;}const r=anchor.getBoundingClientRect();setHint({x:Math.max(12,Math.min(innerWidth-292,r.left)),y:Math.max(12,Math.min(innerHeight-64,r.bottom+10))});};
  const hide=()=>setHint(null);document.addEventListener("pointerover",show);document.addEventListener("focusin",show);document.addEventListener("pointerout",hide);document.addEventListener("focusout",hide);window.addEventListener("scroll",hide,{passive:true});document.addEventListener("click",hide);
  return()=>{document.removeEventListener("pointerover",show);document.removeEventListener("focusin",show);document.removeEventListener("pointerout",hide);document.removeEventListener("focusout",hide);window.removeEventListener("scroll",hide);document.removeEventListener("click",hide);};
 },[]);
 return hint?<div role="tooltip" className="originales-entry-hint" style={{left:hint.x,top:hint.y}}>{locale==="ar"?"انتقل إلى تجربة أوريجينال ماج بارفام":"Enter the Originales MagParfum experience"} <span aria-hidden>↗</span></div>:null;
}
