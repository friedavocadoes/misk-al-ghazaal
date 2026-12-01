import {Suspense} from "react";
import {notFound} from "next/navigation";
import {getStorefrontSettings} from "@/lib/storefront-settings";
import {Compare} from "@/features/design/components/compare-page";
export const metadata={title:"Compare fragrances"};
export default async function Page(){if(!(await getStorefrontSettings()).features.compare)notFound();return <div className="container section-sm"><h1 className="h1">Compare fragrances</h1><Suspense fallback={null}><Compare/></Suspense></div>;}
