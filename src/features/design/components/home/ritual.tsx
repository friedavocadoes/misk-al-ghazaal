"use client";
import Image from "@/components/ui/storefront-image";
import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/features/design/lib/commerce/types";
import {
  gsap,
  useGSAP,
  MQ,
  MOTION,
  ScrollTrigger,
} from "@/features/design/lib/gsap";
import { productHref } from "@/features/design/lib/commerce/href";
import { money } from "@/features/design/lib/format";
import { useLocale, fmt } from "../providers";
import { AddToBag } from "../add-to-bag";
import { SplitHeading } from "../motion/split-heading";

/**
 * The Arabian ritual: a three-step story (room → clothes → skin) on the left,
 * an editorial mosaic of the three products on the right, and one action for the whole set.
 */
export function Ritual({
  products,
}: {
  products: Product[];
  background?: string;
}) {
  const { t, locale, href } = useLocale();
  const root = useRef<HTMLElement>(null);
  const total = products.reduce((s, p) => s + p.price, 0);
  const steps = t.home.ritualSteps;
  // The step in focus: set by scroll (each step as it crosses the middle of the screen), hover or keyboard focus.
  // Its tile comes forward in the mosaic and the gold rail fills to it.
  const [active, setActive] = useState(0);
  // The rail runs from the first dot to the last; its fill ends exactly at the active step's dot.
  const stepsRef = useRef<HTMLOListElement>(null);
  const [rail, setRail] = useState({ top: 0, height: 0, fill: 0 });
  useEffect(() => {
    const measure = () => {
      const ol = stepsRef.current;
      if (!ol) return;
      const dots = Array.from(ol.querySelectorAll<HTMLElement>(".rt-num")).map(
        (d) => d.offsetTop + d.offsetHeight / 2,
      );
      if (dots.length < 2) return;
      // offsetTop of .rt-num is relative to its step; add the step's own offset
      const steps = Array.from(ol.children) as HTMLElement[];
      const ys = steps.map((st, i) => st.offsetTop + dots[i]);
      setRail({
        top: ys[0],
        height: ys[ys.length - 1] - ys[0],
        fill: ys[Math.min(active, ys.length - 1)] - ys[0],
      });
    };
    measure();
    const observer=new ResizeObserver(measure);
    if(stepsRef.current)observer.observe(stepsRef.current);
    window.addEventListener("resize", measure);
    return () => {observer.disconnect();window.removeEventListener("resize", measure);};
  }, [active]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from(".rt-step", {
          y: MOTION.distance,
          autoAlpha: 0,
          stagger: 0.12,
          duration: MOTION.reveal,
          scrollTrigger: {
            trigger: ".rt-steps",
            start: MOTION.start,
            once: true,
          },
        });
        gsap.from(".rt-tile", {
          y: MOTION.distance,
          autoAlpha: 0,
          stagger: 0.12,
          duration: MOTION.reveal,
          scrollTrigger: {
            trigger: ".rt-mosaic",
            start: MOTION.start,
            once: true,
          },
        });
      });
      gsap.utils.toArray<HTMLElement>(".rt-step").forEach((el, i) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 60%",
          end: "bottom 60%",
          onToggle: (st) => st.isActive && setActive(i),
        });
      });
    },
    { scope: root },
  );

  return (
    <section data-home-section="ritual" className="ritual-v2 dark" ref={root} data-theme="dark">
      <div className="container rt-grid">
        <div className="rt-copy">
          <p className="eyebrow">{t.home.ritualEyebrow}</p>
          <SplitHeading className="h2">{t.home.ritualTitle}</SplitHeading>
          <p className="lead rt-lead">{t.home.ritualLine}</p>

          <ol
            className="rt-steps"
            ref={stepsRef}
            style={
              {
                "--rt-rail-top": `${rail.top}px`,
                "--rt-rail-h": `${rail.height}px`,
                "--rt-fill": `${rail.fill}px`,
              } as React.CSSProperties
            }
          >
            {products.map((p, i) => (
              <li
                key={p.slug}
                className={`rt-step${active === i ? " is-on" : ""}${i < active ? " is-past" : ""}`}
                onMouseEnter={() => setActive(i)}
                onFocusCapture={() => setActive(i)}
              >
                <span className="rt-num">{String(i + 1).padStart(2, "0")}</span>
                <div className="rt-step-body">
                  <span className="rt-step-title">{steps[i]?.t}</span>
                  <span className="rt-step-text">{steps[i]?.d}</span>
                  <Link prefetch={false} href={href(productHref(p))} className="rt-step-product">
                    {p.name} <span aria-hidden="true">·</span>{" "}
                    {money(p.price, locale)}
                  </Link>
                </div>
              </li>
            ))}
          </ol>

          <div className="rt-buy">
            <div className="rt-total">
              <span>{t.home.ritualTotal}</span>
              <strong>{money(total, locale)}</strong>
            </div>
            <AddToBag
              disabled={products.some(p=>!p.inStock)}
              slug={products[0].slug}
              extraSlugs={products.slice(1).map((p) => p.slug)}
              className="btn btn-primary"
              label={products.some(p=>!p.inStock) ? t.ux.soldOut : fmt(t.home.addRitual, { amount: money(total, locale) })}
            />
          </div>
        </div>

        <div className="rt-mosaic" data-active={active + 1}>
          {products.map((p, i) => (
            <Link prefetch={false}
              key={p.slug}
              href={href(productHref(p))}
              className={`rt-tile rt-tile-${i + 1}${active === i ? " is-on" : ""}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <span className="rt-tile-media">
                {p.images[0] && (
                  <Image
                    src={p.images[0]}
                    alt={p.name}
                    fill
                    sizes="(min-width: 900px) 30vw, 90vw"
                  />
                )}
              </span>
              <span className="rt-tile-tag">
                <span className="rt-tile-num">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {p.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
