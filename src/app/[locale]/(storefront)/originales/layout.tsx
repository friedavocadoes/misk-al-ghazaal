import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getOriginalesProducts } from "@/features/originales/data";
import { OriginalesChrome } from "@/features/originales/OriginalesChrome";
import { OriginalesLoading } from "@/features/originales/OriginalesLoading";
import { ORIGINALES_ENABLED } from "@/features/originales/config";
import { Manrope, Inter, Noto_Sans_Arabic } from "next/font/google";
import "@/features/originales/portal.css";
const atelierFont = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-originales",
});

const atelierBody = Inter({subsets:["latin"],display:"swap",variable:"--font-originales-body"});
const atelierArabic = Noto_Sans_Arabic({subsets:["arabic"],display:"swap",variable:"--font-arabic"});

export default async function OriginalesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!ORIGINALES_ENABLED) notFound();
  const products = await getOriginalesProducts();
  return (
    <Suspense fallback={<OriginalesLoading />}>
      <OriginalesChrome
        products={products}
        fontClassName={`${atelierFont.variable} ${atelierBody.variable} ${atelierArabic.variable}`}
      >
        {children}
      </OriginalesChrome>
    </Suspense>
  );
}
