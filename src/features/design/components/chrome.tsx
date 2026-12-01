"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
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
  const privatePage = /^\/(?:en\/|ar\/)?(?:orders|preferences)(?:\/|$)/.test(
    path,
  );
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <SmoothScroll />
      {!privatePage && <Loader />}
      <Header />
      {editor}
      <main id="main" className="design-main">
        {children}
      </main>
      <Footer />
      <BagDrawer />
      <WhatsAppFab />
      <Cascade />
    </>
  );
}
