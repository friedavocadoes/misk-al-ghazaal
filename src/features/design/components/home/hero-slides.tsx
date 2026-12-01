"use client";
import { DesignImage as Image } from "@/features/design/components/media";
import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  HERO_SLIDE_SECONDS,
  type HeroSlide,
} from "@/features/design/data/hero";
import { gsap, useGSAP, MOTION, afterIntro } from "@/features/design/lib/gsap";
import { useLocale } from "../providers";
import { IconArrow, IconArrowBack } from "../ui/icons";

/**
 * Full-screen hero slideshow with video support.
 * - Autoplays every few seconds with Apple-style progress bars; pauses on hover, focus,
 *   when the tab is hidden, or when the visitor presses pause.
 * - Swipe on touch, arrow keys on desktop; directions flip in Arabic.
 * - Videos play only on the visible slide; reduced-motion visitors get still images and no autoplay.
 */
export function HeroSlides({
  slides: heroSlides = [],
}: {
  slides?: HeroSlide[];
}) {
  const { locale, href, t } = useLocale();
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const progress = useRef<gsap.core.Tween | null>(null);
  const prev = useRef(0);
  const touchX = useRef<number | null>(null);
  const n = heroSlides.length;
  const rtl = locale === "ar";
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const q = matchMedia("(max-width:767px)");
    const sync = () => setMobile(q.matches);
    sync();
    q.addEventListener("change", sync);
    return () => q.removeEventListener("change", sync);
  }, []);

  const go = useCallback((i: number) => setIndex(((i % n) + n) % n), [n]);

  useEffect(
    () =>
      setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches),
    [],
  );

  // Slide transition: crossfade + slow push-in on media, words rise on the new slide's text.
  useGSAP(
    () => {
      const el = root.current!;
      const slides = el.querySelectorAll<HTMLElement>(".hs-slide");
      const media = el.querySelectorAll<HTMLElement>(".hs-media");
      const from = prev.current;
      prev.current = index;
      if (reduce) {
        gsap.set(slides, { autoAlpha: 0 });
        gsap.set(media, { autoAlpha: 0 });
        gsap.set([slides[index], media[index]], { autoAlpha: 1 });
        return;
      }
      const first = from === index;
      gsap.set(media, { zIndex: 0 });
      gsap.set(media[index], { zIndex: 1 });
      gsap.fromTo(
        media[index],
        { autoAlpha: first ? 1 : 0 },
        { autoAlpha: 1, duration: first ? 0 : MOTION.heading, ease: "brand" },
      );
      gsap.fromTo(
        media[index].querySelector(".hs-zoom"),
        { scale: 1.08 },
        { scale: 1, duration: HERO_SLIDE_SECONDS + 1.2, ease: "none" },
      );
      if (!first)
        gsap.to(media[from], {
          autoAlpha: 0,
          duration: MOTION.heading,
          delay: 0.2,
          ease: "brand",
        });

      gsap.set(slides, { autoAlpha: 0 });
      const parts = slides[index].querySelectorAll(
        ".hs-eyebrow, .hs-title .w, .hs-line, .hs-ctas",
      );
      const run = () => {
        gsap.set(slides[index], { autoAlpha: 1 });
        gsap.fromTo(
          parts,
          { yPercent: 0, y: 28, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: MOTION.reveal,
            stagger: 0.06,
            delay: first ? 0.1 : 0.2,
          },
        );
      };
      if (first) afterIntro(run);
      else run();
    },
    { scope: root, dependencies: [index, reduce] },
  );

  // Progress bar drives autoplay.
  useEffect(() => {
    const bar =
      root.current?.querySelectorAll<HTMLElement>(".hs-bar-fill")[index];
    root.current
      ?.querySelectorAll<HTMLElement>(".hs-bar-fill")
      .forEach((b, i) => {
        gsap.set(b, { scaleX: i < index ? 1 : 0 });
      });
    if (!bar || reduce) return;
    progress.current?.kill();
    progress.current = gsap.fromTo(
      bar,
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: HERO_SLIDE_SECONDS,
        ease: "none",
        onComplete: () => go(index + 1),
      },
    );
    return () => {
      progress.current?.kill();
    };
  }, [index, reduce, go]);

  useEffect(() => {
    if (!progress.current) return;
    if (paused || userPaused) progress.current.pause();
    else progress.current.resume();
  }, [paused, userPaused, index]);

  // Play only the visible slide's video.
  useEffect(() => {
    root.current?.querySelectorAll<HTMLVideoElement>("video").forEach((v) => {
      if (Number(v.dataset.i) === index && !userPaused && !reduce)
        v.play().catch(() => {});
      else v.pause();
    });
  }, [index, userPaused, reduce]);

  // Pause when the tab is hidden or the hero scrolls out of view.
  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), {
      threshold: 0.2,
    });
    if (root.current) io.observe(root.current);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
    };
  }, []);

  const step = (d: 1 | -1) => go(index + d);

  return (
    <section
      ref={root}
      className="hs"
      data-theme="dark"
      aria-roledescription="carousel"
      aria-label="Misk Al Gazaal"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(rtl ? -1 : 1);
        if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50)
          step(((dx < 0 ? 1 : -1) * (rtl ? -1 : 1)) as 1 | -1);
        touchX.current = null;
      }}
    >
      {heroSlides.map((s, i) => (
        <div
          key={s.id}
          className="hs-media"
          aria-hidden="true"
          style={{ opacity: i === 0 ? 1 : 0 }}
        >
          <div className="hs-zoom">
            <Image
              src={mobile && s.mobileImage ? s.mobileImage : s.image}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              style={{ objectFit: "cover", objectPosition: s.focus }}
            />
            {(mobile ? s.mobileVideo || s.video : s.video) && (
              <video
                data-i={i}
                className="hs-video"
                src={mobile ? s.mobileVideo || s.video : s.video}
                poster={mobile && s.mobileImage ? s.mobileImage : s.image}
                muted
                loop
                playsInline
                preload={i === 0 ? "auto" : "metadata"}
                style={{ objectPosition: s.focus }}
              />
            )}
          </div>
        </div>
      ))}
      <div className="hs-tint" aria-hidden="true" />
      <button
        type="button"
        className="hs-scroll"
        aria-label={locale === "ar" ? "مرّر للأسفل" : "Scroll down"}
        onClick={() => {
          const next = root.current?.nextElementSibling as HTMLElement | null;
          const header = document.querySelector(
            ".header",
          ) as HTMLElement | null;
          if (next)
            window.scrollTo({
              top:
                next.getBoundingClientRect().top +
                window.scrollY -
                (header?.offsetHeight ?? 0),
              behavior: "smooth",
            });
        }}
      >
        <span className="hs-scroll-label">
          {locale === "ar" ? "مرّر" : "Scroll"}
        </span>
        <span className="hs-scroll-line" aria-hidden="true">
          <span />
        </span>
      </button>

      <div className="container hs-inner">
        {heroSlides.map((s, i) => {
          const Title = i === 0 ? "h1" : "h2";
          return (
            <div
              key={s.id}
              className="hs-slide"
              data-align={s.align}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${n}`}
              aria-hidden={i !== index}
              style={{
                opacity: i === 0 ? 1 : 0,
                visibility: i === 0 ? "visible" : "hidden",
              }}
            >
              <p className="eyebrow hs-eyebrow">{s.eyebrow[locale]}</p>
              <Title className="h-hero hs-title">
                {s.title[locale].split(" ").map((w, k, arr) => (
                  <span key={k}>
                    <span className="w">{w}</span>
                    {k < arr.length - 1 ? " " : ""}
                  </span>
                ))}
              </Title>
              <p className="lead hs-line">{s.line[locale]}</p>
              <div className="hs-ctas">
                <Link
                  href={href(s.cta.href)}
                  className="btn btn-primary"
                  tabIndex={i === index ? 0 : -1}
                >
                  {s.cta.label[locale]}
                </Link>
                {s.cta2 && (
                  <Link
                    href={href(s.cta2.href)}
                    className="btn btn-secondary"
                    tabIndex={i === index ? 0 : -1}
                  >
                    {s.cta2.label[locale]}
                  </Link>
                )}
              </div>
            </div>
          );
        })}

        <div className="hs-controls">
          <div className="hs-tabs" role="tablist" aria-label="Slides">
            {heroSlides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                className="hs-tab"
                onClick={() => go(i)}
              >
                <span className="hs-bar">
                  <span className="hs-bar-fill" />
                </span>
                <span className="hs-tab-label">{s.tab[locale]}</span>
              </button>
            ))}
          </div>
          <div className="hs-buttons">
            <button
              type="button"
              className="hs-btn"
              aria-label={userPaused ? t.common.play : t.common.pause}
              aria-pressed={userPaused}
              onClick={() => setUserPaused(!userPaused)}
            >
              {userPaused ? (
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M8 5v14l11-7z"
                    style={{ fill: "currentColor", stroke: "none" }}
                  />
                </svg>
              ) : (
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14M16 5v14" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
