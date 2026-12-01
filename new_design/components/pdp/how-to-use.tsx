'use client';
import { useRef } from 'react';
import { gsap, useGSAP, MQ, MOTION } from '@/lib/gsap';
import { useLocale } from '../providers';

/** 7hink: step-by-step-timeline + draw-path-on-scroll. */
export function HowToUse() {
  const { t } = useLocale();
  const root = useRef<HTMLOListElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo('.steps-line line', { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: root.current!, start: 'top 70%', end: 'bottom 60%', scrub: true } });
        gsap.from('.step', { autoAlpha: 0, y: MOTION.distance, duration: MOTION.reveal, stagger: 0.12, scrollTrigger: { trigger: root.current!, start: MOTION.start, once: true } });
      });
    },
    { scope: root },
  );
  return (
    <ol className="steps" ref={root} style={{ listStyle: 'none', margin: 0 }}>
      <svg className="steps-line" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 2 100">
        <line x1="1" y1="0" x2="1" y2="100" stroke="var(--color-secondary-dark)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      {t.product.stepsBakhoor.map((s, i) => (
        <li key={s.t} className="step">
          <span className="step-num step-marker">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="h3">{s.t}</h3>
          <p className="muted" style={{ margin: '6px 0 0' }}>{s.d}</p>
        </li>
      ))}
    </ol>
  );
}
