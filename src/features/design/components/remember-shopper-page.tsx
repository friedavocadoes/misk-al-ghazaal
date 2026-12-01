"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {SHOPPER_RETURN_KEY,rememberableShopperPage} from "@/lib/auth-return";
export function RememberShopperPage(){const pathname=usePathname();useEffect(()=>{
 const remember=()=>{const path=location.pathname+location.search+location.hash;if(rememberableShopperPage(path))try{sessionStorage.setItem(SHOPPER_RETURN_KEY,path);}catch{}};
 remember();document.addEventListener("click",remember,true);return()=>document.removeEventListener("click",remember,true);
},[pathname]);return null;}
