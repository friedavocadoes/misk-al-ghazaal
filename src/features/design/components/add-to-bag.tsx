"use client";
import { useState } from "react";
import { useCart } from "@/features/design/lib/cart";
import { useLocale } from "./providers";
import { IconCheck } from "./ui/icons";

export function AddToBag({
  slug,
  variantId,
  qty = 1,
  label,
  className = "btn btn-primary btn-block",
  imageSelector,
  extraSlugs = [],
  disabled = false,
}: {
  slug: string;
  variantId?: string;
  qty?: number;
  label?: string;
  className?: string;
  imageSelector?: string;
  extraSlugs?: string[];
  disabled?: boolean;
}) {
  const { t } = useLocale();
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      className={className}
      data-added={done || undefined}
      onClick={() => {
        add(slug, qty, variantId);
        extraSlugs.forEach((s) => add(s, 1));
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? (
        <>
          <IconCheck /> {t.product.added}
        </>
      ) : (
        (label ?? t.product.addToBag)
      )}
    </button>
  );
}
