import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {CorporateIntro} from "@/features/design/components/optional-content";
export default async function Page(){if(!(await getStorefrontSettings()).features.corporateGifting)notFound();return <CorporateIntro/>;}
