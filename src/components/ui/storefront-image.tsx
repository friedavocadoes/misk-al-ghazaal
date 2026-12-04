"use client";
import Image, {type ImageProps} from "next/image";
import {createContext,useContext,useState,type ReactNode} from "react";
import {usePathname} from "next/navigation";
import {variantSource,type MediaManifest} from "@/lib/media-variants-model";
const Media=createContext<MediaManifest>({});
export function StorefrontMediaProvider({manifest,children}:{manifest:MediaManifest;children:ReactNode}) {
  const path=usePathname();
  const originals=/^\/(?:ar\/|en\/)?originales(?:\/|$)/.test(path);
  return <Media.Provider value={originals?EMPTY:manifest}>{children}</Media.Provider>;
}
const EMPTY:MediaManifest={};
/** Public static derivatives, with the original Next/Image behavior as a safe fallback.
 * Unknown/new CMS URLs keep rendering immediately without waiting for a deployment. */
export default function StorefrontImage(props:ImageProps) {
  const manifest=useContext(Media);
  const [failed,setFailed]=useState<ImageProps["src"]|null>(null);
  const variants=typeof props.src==="string"?manifest[props.src]:undefined;
  if(!variants?.length||failed===props.src)return <Image {...props} alt={props.alt}/>;
  const source=variantSource(variants,props.sizes,props.width);
  const eager=props.priority||props.preload||props.loading==="eager";
  return <>
    {eager&&<link rel="preload" as="image" imageSrcSet={source.srcSet} imageSizes={source.sizes} fetchPriority="high"/>}
    <picture style={{display:"contents"}}>
      <source style={{display:"none"}} type="image/webp" {...source}/>
      {/* Source preload above must not also preload the full-resolution fallback. */}
      <Image {...props} alt={props.alt} priority={false} preload={false} loading="lazy" onError={()=>setFailed(props.src)}/>
    </picture>
  </>;
}
