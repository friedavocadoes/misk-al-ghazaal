"use client";
import {useCallback,useSyncExternalStore} from "react";
const subscribeReady=()=>()=>{};
const yes=()=>true,no=()=>false;
/** Consistent SSR/hydration snapshot without a separate mount effect per component. */
export function useBrowserReady(){return useSyncExternalStore(subscribeReady,yes,no);}
export function useBrowserMedia(query:string){
  const subscribe=useCallback((notify:()=>void)=>{
    const media=matchMedia(query);media.addEventListener("change",notify);
    return()=>media.removeEventListener("change",notify);
  },[query]);
  const snapshot=useCallback(()=>matchMedia(query).matches,[query]);
  return useSyncExternalStore(subscribe,snapshot,no);
}
