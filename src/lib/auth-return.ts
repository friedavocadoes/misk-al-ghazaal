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
export function shopperAuthDestination(value:unknown,locale:string):string{
 const path=safeShopperReturn(value)||"/";
 if(/^\/(?:ar|en)(?=\/|$)/.test(path))return path.replace(/^\/en(?=\/|$)/,"")||"/";
 return locale==="ar"?`/ar${path==="/"?"":path}`:path;
}
export function shopperNavigationTarget(path:string){return {href:path.replace(/^\/(?:ar|en)(?=\/|$)/,"")||"/",locale:path==="/ar"||path.startsWith("/ar/")?"ar" as const:"en" as const};}
