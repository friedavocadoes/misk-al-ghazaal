import type { ReactNode } from "react";
import { Logo } from "./logo";

/** One designed empty / error state for the whole site: brand mark, title, line, actions. */
export function EmptyState({
  title,
  line,
  children,
  heading = "h2",
}: {
  title: string;
  line?: string;
  children?: ReactNode;
  heading?: "h1" | "h2";
}) {
  const H = heading;
  return (
    <div className="empty-state">
      <Logo variant="mark" alt="" className="empty-mark" />
      <H className="h3 empty-title">{title}</H>
      {line && <p className="muted empty-line">{line}</p>}
      {children && <div className="empty-actions">{children}</div>}
    </div>
  );
}

/** Shown wherever a product has no image yet. */
export function ImageFallback({ label }: { label: string }) {
  return (
    <span className="img-fallback">
      <Logo variant="mark" alt="" className="img-fallback-mark" />
      <span>{label}</span>
    </span>
  );
}
