"use client";
import {useEffect} from "react";
const owners=new Set<symbol>();let previous="";
/** Each overlay releases only its own lock, including during route departures. */
export function useScrollLock(active:boolean){useEffect(()=>{if(!active)return;const owner=Symbol();if(!owners.size){previous=document.documentElement.style.overflow;document.documentElement.style.overflow="hidden";}owners.add(owner);return()=>{owners.delete(owner);if(!owners.size)document.documentElement.style.overflow=previous;};},[active]);}
