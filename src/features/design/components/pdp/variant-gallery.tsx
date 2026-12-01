"use client";
import type { Product } from "@/lib/types";
import { useProductVariant } from "@/components/product/ProductSelection";
import { variantImages } from "@/lib/product-options";
import { Gallery } from "./gallery";
export function DesignVariantGallery({ product }: { product: Product }) {
  const { variant } = useProductVariant(product);
  return (
    <Gallery
      key={variant?.id ?? product.id}
      images={variantImages(product, variant)}
      name={variant?.nameOverride ?? product.title}
    />
  );
}
