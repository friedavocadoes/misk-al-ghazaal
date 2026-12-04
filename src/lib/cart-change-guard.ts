import type {CartItem} from "./types";
export type CartChangeGuard=(next:CartItem[],commit:()=>void)=>void;
let guard:CartChangeGuard|undefined;
export function registerCartChangeGuard(next:CartChangeGuard){guard=next;return()=>{if(guard===next)guard=undefined;};}
/** Purchase completion and account isolation deliberately bypass user-removal confirmations. */
export function guardedCartChange(next:CartItem[],commit:()=>void){if(guard)guard(next,commit);else commit();}
