import {getBlogs,blogUrl} from "@/lib/blogs";
import {redirect} from "@/i18n/navigation";
import {notFound} from "next/navigation";
import {toLocale} from "@/lib/i18n";
export default async function Page({params}:{params:Promise<{locale:string;slug:string}>}){const {locale,slug}=await params,p=(await getBlogs()).find(p=>p.slug===slug);if(!p)notFound();redirect({href:blogUrl(p),locale:toLocale(locale)});}
