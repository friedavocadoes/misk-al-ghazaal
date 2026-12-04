export type MediaVariant = {src:string;width:number};
export type MediaManifest = Record<string,MediaVariant[]>;
/** Explicit source sizes retain the existing responsive layout, including fill images. */
export function variantSource(variants:MediaVariant[],sizes?:string,width?:number|string) {
  return {srcSet:variants.map(v=>`${v.src} ${v.width}w`).join(", "),sizes:sizes || (width?`${width}px`:"100vw")};
}
