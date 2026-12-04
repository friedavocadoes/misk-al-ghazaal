"use client";
import Image from "@/components/ui/storefront-image";
import OriginalImage from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION } from "@/features/design/lib/gsap";
import { useDialog } from "@/features/design/lib/use-dialog";
import { useLocale } from "../providers";
import { IconArrow, IconArrowBack } from "../ui/icons";

/** 7hink: parallax-image-gallery-with-thumbnails + click-to-zoom-basic. */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const zoomRef = useRef<HTMLDivElement>(null);
  const { t } = useLocale();
  useDialog(zoomRef, zoom, () => setZoom(false));
  const main = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    if (
      !main.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    gsap.fromTo(
      main.current.querySelector("img"),
      { autoAlpha: 0.4, scale: 1.03 },
      { autoAlpha: 1, scale: 1, duration: MOTION.base },
    );
  }, [i]);

  if (!images.length) return <div className="gallery-main" />;
  const go = (d: number) =>
    setI((x) => (x + d + images.length) % images.length);

  return (
    <div className="pdp-gallery">
      <div className="gallery-stage">
        <div
          id="pdp-media"
          ref={main}
          className="gallery-main"
          role="button"
          tabIndex={0}
          aria-label={`${t.common.zoom}: ${name}`}
          onClick={() => setZoom(true)}
          onKeyDown={(e) =>
            (e.key === "Enter" || e.key === " ") && setZoom(true)
          }
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
            if (Math.abs(dx) > 40) go(dx < 0 ? rtl : -rtl);
            touch.current = null;
          }}
        >
          <Image
            key={images[i]}
            src={images[i]}
            alt={`${name}, ${i + 1} / ${images.length}`}
            fill
            sizes="(min-width:1440px) 780px, (min-width:960px) 55vw, 100vw"
            priority={i === 0}
          />
        </div>
        {images.length > 1 && (
          <>
            {/* Previous / next photo. Siblings of the zoom area (a button can't sit inside a button). */}
            <button
              type="button"
              className="gallery-arrow gallery-prev"
              aria-label={t.common.prev}
              onClick={() => go(-1)}
            >
              <IconArrowBack />
            </button>
            <button
              type="button"
              className="gallery-arrow gallery-next"
              aria-label={t.common.next}
              onClick={() => go(1)}
            >
              <IconArrow />
            </button>
            <span className="gallery-count" dir="ltr" aria-hidden="true">
              {i + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery-thumbs">
          {images.map((src, n) => (
            <button
              key={src}
              type="button"
              aria-current={n === i}
              aria-label={`${t.common.image} ${n + 1}`}
              onClick={() => setI(n)}
            >
              <Image src={src} alt="" width={72} height={88} />
            </button>
          ))}
        </div>
      )}
      {zoom && (
        <div
          ref={zoomRef}
          className="zoom"
          onClick={() => setZoom(false)}
          role="dialog"
          aria-modal="true"
          aria-label={name}
        >
          <div className="zoom-frame">
            <OriginalImage
              src={images[i]}
              alt={name}
              fill
              sizes="100vw"
              quality={90}
              priority
            />
          </div>
          <button
            type="button"
            className="zoom-close"
            aria-label={t.nav.close}
            onClick={() => setZoom(false)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
