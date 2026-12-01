'use client';
import { useEffect, useState, type ReactNode } from 'react';

let firstPaint = true;

/**
 * Page transition. Next.js re-mounts a template on every navigation, so each new page
 * fades up gently. The first page load is not animated (no hydration mismatch, and the
 * largest image paints at once). Reduced-motion visitors get no animation (CSS).
 */
export default function Template({ children }: { children: ReactNode }) {
  const [animate] = useState(() => !firstPaint);
  useEffect(() => {
    firstPaint = false;
  }, []);
  return <div className={animate ? 'page-enter' : undefined}>{children}</div>;
}
