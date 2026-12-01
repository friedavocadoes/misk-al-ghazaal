"use client";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/features/design/lib/gsap";

/** 7hink: highlight-text-on-scroll. Words light up from muted to ink as the paragraph scrolls through. */
export function HighlightText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const els = ref.current!.querySelectorAll(".word");
        gsap.to(els, {
          color: "var(--hl-to, var(--color-ink))",
          stagger: 0.1,
          ease: "none",
          scrollTrigger: {
            trigger: ref.current!,
            start: "top 75%",
            end: "bottom 45%",
            scrub: true,
          },
        });
      });
      mm.add(MQ.reduce, () => {
        gsap.set(ref.current!.querySelectorAll(".word"), {
          color: "var(--hl-to, var(--color-ink))",
        });
      });
    },
    { scope: ref },
  );
  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={i} className="word">
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
