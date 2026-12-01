import type { ElementType, ReactNode } from "react";

/**
 * A title that takes part in the site-wide cascade (components/motion/cascade.tsx).
 * Kept as a component so existing pages don't change; the animation itself lives in one place.
 * `onScroll` is no longer needed: titles in view at load play at once, others on scroll.
 */
export function SplitHeading({
  children,
  as: Tag = "h2",
  className,
  delay = 0,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  onScroll?: boolean;
  delay?: number;
}) {
  return (
    <Tag className={className} data-cascade-delay={delay || undefined}>
      {children}
    </Tag>
  );
}
