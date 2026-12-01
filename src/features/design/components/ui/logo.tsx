/* Logo usage per the brand rules: never recolor, stretch or add effects. */
type Variant =
  "horizontal" | "wordmark" | "mark" | "stacked" | "stacked-angled" | "badge";

export function Logo({
  variant,
  tone = "teal",
  className,
  alt = "Misk Al Gazaal",
  priority,
}: {
  variant: Variant;
  tone?: "teal" | "champagne";
  className?: string;
  alt?: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/logos/${variant}-${tone}.svg`}
      alt={alt}
      className={className}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}

/**
 * Compact lockup for small sizes (scrolled header, phones): calligraphy mark + "MISK AL GAZAAL",
 * without the "PERFUMES" line, which becomes unreadable when small.
 */
export function LogoCompact({
  tone = "teal",
  className,
}: {
  tone?: "teal" | "champagne";
  className?: string;
}) {
  return (
    <span
      className={`logo-compact${className ? ` ${className}` : ""}`}
      role="img"
      aria-label="Misk Al Gazaal"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/logos/mark-${tone}.svg`}
        alt=""
        className="logo-compact-mark"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/logos/wordmark-${tone}.svg`}
        alt=""
        className="logo-compact-word"
      />
    </span>
  );
}
