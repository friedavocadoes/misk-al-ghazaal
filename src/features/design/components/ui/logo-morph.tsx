import {
  LOGO_MARK,
  LOGO_PERFUMES,
  LOGO_VIEWBOX,
  LOGO_WORD,
} from "./logo-parts";

type P = [string, string | null];
const paths = (list: P[]) =>
  list.map(([d, rule], i) => (
    <path
      key={i}
      d={d}
      fillRule={rule ? "evenodd" : undefined}
      clipRule={rule ? "evenodd" : undefined}
    />
  ));

/**
 * The horizontal logo as one live SVG. In compact mode the "PERFUMES" line drops away,
 * the wordmark grows and settles beside the mark, and the whole lockup shrinks, all in one motion.
 * Colour follows CSS `color`, so teal ↔ champagne fades smoothly too.
 */
export function LogoMorph({
  compact,
  className,
}: {
  compact: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={`logo-morph${compact ? " is-compact" : ""}${className ? ` ${className}` : ""}`}
      role="img"
      aria-label="Misk Al Gazaal"
      fill="currentColor"
    >
      <g className="lm-mark">{paths(LOGO_MARK as P[])}</g>
      <g className="lm-word">{paths(LOGO_WORD as P[])}</g>
      <g className="lm-perfumes">{paths(LOGO_PERFUMES as P[])}</g>
    </svg>
  );
}
