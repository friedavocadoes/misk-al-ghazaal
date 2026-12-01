"use client";
import type { Product } from "@/features/design/lib/commerce/types";
import { useLocale } from "../providers";

/** Longevity and projection as two 5-step meters, with the step named in words. */
export function ScentProfile({
  profile,
  demo,
  bare,
  only,
}: {
  profile: NonNullable<Product["profile"]>;
  demo?: boolean;
  bare?: boolean;
  only?: "longevity" | "projection";
}) {
  const { t } = useLocale();
  const rows = [
    {
      key: "longevity",
      label: t.ux.longevity,
      value: profile.longevity,
      words: t.ux.longevityScale,
    },
    {
      key: "projection",
      label: t.ux.projection,
      value: profile.projection,
      words: t.ux.projectionScale,
    },
  ].filter((r) => !only || r.key === only);
  return (
    <div className="scent-profile">
      {!bare && (
        <p className="eyebrow" style={{ margin: 0 }}>
          {t.ux.profileTitle}
          {demo && <span className="draft-flag">{t.ux.demo}</span>}
        </p>
      )}
      {rows.map((r) => (
        <div key={r.key} className="meter-row">
          <span className="meter-label">{r.label}</span>
          <span
            className="meter"
            role="meter"
            aria-label={r.label}
            aria-valuemin={1}
            aria-valuemax={5}
            aria-valuenow={r.value}
            aria-valuetext={r.words[r.value - 1]}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={n <= r.value ? "on" : ""} />
            ))}
          </span>
          <span className="meter-word small muted">{r.words[r.value - 1]}</span>
        </div>
      ))}
    </div>
  );
}
