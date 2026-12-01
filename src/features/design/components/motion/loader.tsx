"use client";
import { useEffect, useRef, useState } from "react";
import { gsap, MOTION } from "@/features/design/lib/gsap";
import { DrawnMark } from "../ui/mark";

/** 7hink: logo-reveal-loader. First visit per session only, under 1.2s, click to skip. */
export function Loader() {
  const [show, setShow] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("mag-loaded")) return;
      sessionStorage.setItem("mag-loaded", "1");
    } catch {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.documentElement.dataset.loading = "1";
    setShow(true);
  }, []);
  const done = () => {
    delete document.documentElement.dataset.loading;
    window.dispatchEvent(new Event("mag:intro-done"));
    setShow(false);
  };
  const hide = () => {
    if (!el.current) return done();
    gsap.to(el.current, {
      autoAlpha: 0,
      duration: MOTION.base,
      ease: "brand",
      onComplete: done,
    });
  };
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(hide, 1200);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  return (
    <div className="loader" ref={el} onClick={hide} aria-hidden="true">
      <DrawnMark />
    </div>
  );
}
