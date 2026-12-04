"use client";
import { useRef, type ReactNode, type ElementType } from "react";
import {
  gsap,
  ScrollTrigger,
  useGSAP,
  MQ,
  MOTION,
  inView,
} from "@/features/design/lib/gsap";

/**
 * 7hink: queued-scroll-reveal. Children marked data-reveal rise in with a short stagger.
 * Items already on screen at load are left alone (no flash of hidden content).
 */
export function Reveal({
  children,
  as: Tag = "div",
  className,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const items = gsap.utils.toArray<HTMLElement>(
          "[data-reveal]",
          ref.current,
        );
        if (!items.length) ref.current!.dataset.revealRoot = "self";
        const targets = (items.length ? items : [ref.current!]).filter(
          (el) => !el.closest("[inert]") && !inView(el),
        );
        if (!targets.length) return;
        gsap.set(targets, { autoAlpha: 0, y: MOTION.distance });
        ScrollTrigger.batch(targets, {
          start: MOTION.start,
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              autoAlpha: 1,
              y: 0,
              duration: MOTION.reveal,
              stagger: MOTION.stagger,
              ease: "reveal",
              overwrite: true,
            }),
        });
      });
    },
    { scope: ref },
  );
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
