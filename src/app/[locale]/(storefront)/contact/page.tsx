import {redirect} from "@/i18n/navigation";
import {toLocale} from "@/lib/i18n";
export default async function Page({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string>>}){const locale=toLocale((await params).locale);const sp=await searchParams;redirect({href:`/pages/contact${sp.topic?`?topic=${encodeURIComponent(sp.topic)}`:""}`,locale});}
