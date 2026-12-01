import {redirect} from "@/i18n/navigation";
import {toLocale} from "@/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string}>}){redirect({href:"/shop",locale:toLocale((await params).locale)});}
