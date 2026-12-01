"use client";
import { useLocale } from "next-intl";
import type { Product } from "@/lib/types";
import { toDesignProduct } from "@/features/design/lib/catalog";
import { ProductCard as Card } from "@/features/design/components/product-card";
export function ProductCard({
  product,
  className,
}: {
  product: Product;
  layoutVariant?: "grid" | "style2" | "left";
  className?: string;
}) {
  const locale = useLocale() === "ar" ? "ar" : "en";
  return (
    <div className={className}>
      <Card product={toDesignProduct(product, locale)} />
    </div>
  );
}
