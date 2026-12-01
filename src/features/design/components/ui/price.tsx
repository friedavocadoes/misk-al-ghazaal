"use client";
import { money, savingPercent } from "@/features/design/lib/format";
import { useLocale, fmt } from "@/features/design/components/providers";

export function Price({
  price,
  original,
  size,
}: {
  price: number;
  original?: number | null;
  size?: "lg";
}) {
  const { locale, t } = useLocale();
  const pct = savingPercent(price, original);
  return (
    <span className={`price${size === "lg" ? " price-lg" : ""}`}>
      {/* Was price first, final price last: the eye ends on what you pay (owner, 30 Nov) */}
      {pct ? (
        <span className="price-was">
          <span className="sr-only">{t.common.was} </span>
          {money(original!, locale)}
        </span>
      ) : null}
      <span className="price-now">{money(price, locale)}</span>
      {pct && size === "lg" ? (
        <span className="badge">{fmt(t.product.save, { n: pct })}</span>
      ) : null}
    </span>
  );
}

export function SaveBadge({
  price,
  original,
}: {
  price: number;
  original?: number | null;
}) {
  const { t } = useLocale();
  const pct = savingPercent(price, original);
  return pct ? (
    <span className="badge">{fmt(t.product.save, { n: pct })}</span>
  ) : null;
}

export function Rating({
  value,
  count,
}: {
  value: number | null;
  count: number;
}) {
  if (!value || !count) return null;
  const full = Math.round(value);
  return (
    <span className="rating" aria-label={`${value} out of 5, ${count} reviews`}>
      <span className="stars" aria-hidden="true">
        {"★".repeat(full)}
        {"☆".repeat(5 - full)}
      </span>
      {value.toFixed(1)} ({count})
    </span>
  );
}
