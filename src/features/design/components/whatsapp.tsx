"use client";
import { usePathname } from "next/navigation";
import { config } from "@/features/design/lib/config";
import { useLocale } from "./providers";
import { IconWhatsApp } from "./ui/icons";

export function waLink(text?: string) {
  return `https://wa.me/${config.whatsappNumber}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Floating WhatsApp button, hidden during checkout. */
export function WhatsAppFab() {
  const { t } = useLocale();
  const path = usePathname() ?? "";
  if (path.includes("/checkout")) return null;
  return (
    <a
      className="wa-fab"
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.product.askWhatsapp}
    >
      <IconWhatsApp />
    </a>
  );
}
