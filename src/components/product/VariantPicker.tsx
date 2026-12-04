"use client";
import {variantSize} from "@/lib/product-metadata";
import type { Product, Variant } from "@/lib/types";

import { cn } from "@/lib/utils";

export function VariantPicker({
  product,
  variant,
  onSelect,
  ar = false,
}: {
  product: Product;
  variant?: Variant;
  onSelect: (id: string) => void;
  ar?: boolean;
}) {
  const groups = [
    ...new Set(product.variants.map((v) => v.concentration ?? "")),
  ];
  const concentration = variant?.concentration ?? "";
  const options = product.variants.filter(
    (v) => (v.concentration ?? "") === concentration,
  );
  if (product.variants.length === 0) return null;
  const button = "size-option";
  return (
    <div className="mt-6 space-y-4">
      {(groups.length > 1 || groups[0]) && (
        <fieldset>
          <legend className="eyebrow">
            {ar ? "التركيز" : "Concentration"}
          </legend>
          <div className="size-options">
            {groups.map((group) => (
              <button
                data-ios-haptic="on"
                type="button"
                key={group}
                aria-pressed={group === concentration}
                onClick={() => {
                  const matching = product.variants.filter(
                    (v) => (v.concentration ?? "") === group,
                  );
                  const next =
                    matching.find(
                      (v) => (v.quantityValue ?? v.capacityMl) === (variant?.quantityValue ?? variant?.capacityMl) && v.quantityUnit === variant?.quantityUnit,
                    ) ?? matching[0];
                  if (next) onSelect(next.id);
                }}
                className={cn(button, group === concentration ? "is-on" : "")}
              >
                {group || (ar ? "خيارات أخرى" : "Other options")}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="eyebrow">{ar ? "الحجم" : "Size"}</legend>
        <div className="size-options">
          {options.map((v) => (
            <button
              data-ios-haptic="on"
              type="button"
              key={v.id}
              onClick={() => onSelect(v.id)}
              aria-pressed={v.id === variant?.id}
              className={cn(
                button,
                "min-w-20",
                v.id === variant?.id ? "is-on" : "",
                product.outOfStock && "text-ink/45",
              )}
            >
              <span>{variantSize(v) || v.title}</span>
              {product.outOfStock && (
                <span className="mt-1 block text-[9px] text-red-700">
                  {ar ? "نفد المخزون" : "Out of stock"}
                </span>
              )}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
