import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {Authenticity} from "@/features/design/components/optional-content";
export default async function Page(){if(!(await getStorefrontSettings()).features.authenticity)notFound();return <Authenticity/>;}
