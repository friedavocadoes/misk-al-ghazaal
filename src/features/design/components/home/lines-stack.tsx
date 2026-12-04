"use client";
import Image from "@/components/ui/storefront-image";
import { Link } from "@/i18n/navigation";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/features/design/lib/gsap";

export type LineItem = {
  k: string;
  title: string;
  copy: string;
  explore: string;
  href: string;
  img?: string;
  alt: string;
};

/**
 * Our lines: each card is one link. Cards stack on scroll and are told apart by scale, not colour:
 * a card grows to full size as it arrives, then shrinks back as the next card slides over it.
 */
export function LinesStack({ items }: { items: LineItem[] }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const slots = gsap.utils.toArray<HTMLElement>(".line-slot");
        // Where a card sticks (its CSS top), measured so the timeline matches the layout at any size.
        const stuckAt = () => parseFloat(getComputedStyle(slots[0]).top) || 0;
        slots.forEach((slot, i) => {
          const card = slot.querySelector<HTMLElement>(".line-card")!;
          // Arrive: grow from 90% to full size, reaching it exactly as the card settles in place
          gsap.fromTo(
            slot,
            { scale: 0.9 },
            {
              scale: 1,
              ease: "none",
              immediateRender: false,
              scrollTrigger: {
                trigger: slot,
                start: "top bottom",
                end: () => `top ${stuckAt()}px`,
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );
          // Leave: only once the next card starts to cover this one, shrink to 88% while it slides over
          const next = slots[i + 1];
          if (next)
            gsap.to(card, {
              scale: 0.88,
              ease: "none",
              scrollTrigger: {
                trigger: next,
                start: () => `top ${stuckAt() + slot.offsetHeight}px`,
                end: () => `top ${stuckAt()}px`,
                scrub: true,
                invalidateOnRefresh: true,
              },
            });
        });
      });
    },
    { scope: root },
  );
  return (
    <div className="lines-stack" ref={root}>
      {items.map((it) => (
        <div key={it.k} className="line-slot">
          <Link prefetch={false} href={it.href} className="line-card" data-theme="light">
            <div>
              <h3 className="h1">{it.title}</h3>
              <p className="lead">{it.copy}</p>
              <span className="link line-link">{it.explore}</span>
            </div>
            {it.img && (
              <Image src={it.img} alt={it.alt} width={800} height={600} />
            )}
          </Link>
        </div>
      ))}
    </div>
  );
}
