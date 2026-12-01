"use client";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { RouteProgress } from "@/components/blocks/RouteProgress";
import { OriginalesHint } from "./originales-hint";
import { RETURN_KEY, safeReturnPath } from "@/features/originales/config";
import { Header } from "./header";
import { Footer } from "./footer";
import { BagDrawer } from "./bag-drawer";
import { SmoothScroll } from "./motion/smooth-scroll";
import { Cascade } from "./motion/cascade";
import { Loader } from "./motion/loader";
import { WhatsAppFab } from "./whatsapp";
export function DesignChrome({
  children,
  editor,
}: {
  children: ReactNode;
  editor?: ReactNode;
}) {
  const path = usePathname();
  useEffect(() => {
    const remember=()=>{const target=safeReturnPath(location.pathname+location.search);if(target)try{sessionStorage.setItem(RETURN_KEY,target);}catch{}};
    remember();document.addEventListener("click",remember,true);return()=>document.removeEventListener("click",remember,true);
  },[path]);
  const privatePage = /^\/(?:en\/|ar\/)?(?:orders|preferences)(?:\/|$)/.test(
    path,
  );
  if (/^\/(?:en\/|ar\/)?originales(?:\/|$)/.test(path)) return <><RouteProgress key="route-progress"/>{editor}{children}</>;
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <RouteProgress key="route-progress" />
      <OriginalesHint />
      <SmoothScroll />
      {!privatePage && <Loader />}
      <Header />
      {editor}
      <main id="main" className={`design-main${/^\/(?:en\/?|ar\/?)?$/.test(path) ? " is-home" : ""}`}>
        {children}
      </main>
      <Footer />
      <BagDrawer />
      <WhatsAppFab />
      <Cascade />
    </>
  );
}
