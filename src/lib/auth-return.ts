/** Public route memory only. No credentials, order keys or preference tokens. */
export const SHOPPER_RETURN_KEY="misk-login-return-v1";
export function safeShopperReturn(value:unknown):string|null{
 if(typeof value!=="string"||!value.startsWith("/")||value.startsWith("//")||/[\\\u0000-\u001f]/.test(value)||value.length>2000)return null;
 const path=value.split(/[?#]/)[0].replace(/^\/(?:en|ar)(?=\/|$)/,"")||"/";
 if(/^\/(?:api|admin|auth|orders|preferences)(?:\/|$)/.test(path)||/^\/account\/(?:login|sign-in|register|forgot|reset)(?:\/|$)/.test(path)||/^\/checkout\/payment(?:\/|$)/.test(path))return null;
 return value;
}
export function rememberableShopperPage(value:string):boolean{
 const safe=safeShopperReturn(value);return !!safe&&!/^\/(?:en\/|ar\/)?account(?:\/|$)/.test(safe);
}
export function safeExplicitAuthReturn(value:unknown):string|null{
 if(typeof value === "string" && /^\/(?:ar\/|en\/)?(?:preferences|orders)\/[a-f0-9]{64}$/.test(value))return value;
 if(typeof value === "string" && /^\/(?:ar\/|en\/)?checkout\/payment\?(?:attempt=[a-zA-Z0-9_-]{1,100}(?:&tap_id=[a-zA-Z0-9_-]{1,100})?|tap_id=[a-zA-Z0-9_-]{1,100})$/.test(value))return value;
 return safeShopperReturn(value);
}
export function shopperAuthDestination(value:unknown,locale:string):string{
 const path=safeExplicitAuthReturn(value)||"/";
 if(/^\/(?:ar|en)(?=\/|$)/.test(path))return path.replace(/^\/en(?=\/|$)/,"")||"/";
 return locale==="ar"?`/ar${path==="/"?"":path}`:path;
}
export function shopperNavigationTarget(path:string){return {href:path.replace(/^\/(?:ar|en)(?=\/|$)/,"")||"/",locale:path==="/ar"||path.startsWith("/ar/")?"ar" as const:"en" as const};}
