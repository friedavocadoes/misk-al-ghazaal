"use client";
import { useRef } from "react";
import { MOTION, gsap, useGSAP, MQ } from "@/features/design/lib/gsap";
import { MARK_PATHS, MARK_VIEWBOX } from "./mark-paths";

/** The calligraphy mark drawing itself in (loader, order confirmation). */
export function DrawnMark({
  color = "#095E66",
  delay = 0,
  onDone,
}: {
  color?: string;
  delay?: number;
  onDone?: () => void;
}) {
  const ref = useRef<SVGSVGElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const paths = ref.current!.querySelectorAll("path");
        gsap.set(paths, { fillOpacity: 0, drawSVG: "0%" });
        gsap
          .timeline({ delay, onComplete: onDone })
          .to(paths, {
            drawSVG: "100%",
            duration: MOTION.heading,
            stagger: 0.04,
            ease: "brand",
          })
          .to(
            paths,
            { fillOpacity: 1, duration: MOTION.base, stagger: 0.02 },
            "-=0.4",
          );
      });
      mm.add(MQ.reduce, () => onDone?.());
    },
    { scope: ref },
  );
  return (
    <svg
      ref={ref}
      viewBox={MARK_VIEWBOX}
      role="img"
      aria-label="Misk Al Gazaal"
    >
      {MARK_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={color}
          stroke={color}
          strokeWidth={1}
          fillRule="evenodd"
        />
      ))}
    </svg>
  );
}
