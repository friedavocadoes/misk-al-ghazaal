import {toLocale} from "@/lib/i18n";
import {designMetadata} from "@/features/design/lib/meta";
import {House} from "@/features/design/components/house-page";
export default function Page(){return <House/>;}

export async function generateMetadata({params}:{params:Promise<{locale:string}>}){const locale=toLocale((await params).locale);return designMetadata(locale,"/our-house","Our House · Misk Al Gazaal","Discover Misk Al Gazaal.","info","about");}
