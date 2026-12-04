"use client";
import { useId } from "react";
import { CONCENTRATIONS } from "@/lib/product-options";
/** A native editable combobox: choose a saved strength or type a new one. */
export function ConcentrationField({value,onChange,options=[],className}:{value:string;onChange:(value:string)=>void;options?:string[];className?:string}) {
  const id=useId();
  return <><input name="concentration" list={id} value={value} onChange={e=>onChange(e.target.value)} maxLength={80} placeholder="Choose or type a concentration" className={className}/><datalist id={id}>{[...new Set([...CONCENTRATIONS,...options])].map(name=><option key={name} value={name}/>)}</datalist><span className="mt-1 block text-xs text-ink/50">New entries are saved to this list when you save the option.</span></>;
}
