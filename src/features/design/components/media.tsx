"use client";
import { useEffect, useState, type ComponentProps } from "react";
import { SafeImage } from "@/components/ui/safe-image";
/** Use the existing upload/image pipeline for admin-selected artwork. */
export function DesignImage({
  mobileSrc,
  mobileFallback,
  fallback = "",
  ...props
}: Omit<ComponentProps<typeof SafeImage>, "fallback"> & {
  fallback?: string;
  mobileSrc?: string;
  mobileFallback?: string;
}) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    if (!mobileSrc) return;
    const q = matchMedia("(max-width:767px)");
    const sync = () => setMobile(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, [mobileSrc]);
  return (
    <SafeImage
      {...props}
      src={mobile && mobileSrc ? mobileSrc : props.src}
      fallback={mobile && mobileSrc ? mobileFallback || fallback : fallback}
    />
  );
}
