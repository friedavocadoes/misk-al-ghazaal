"use client";
import type {Product} from "@/lib/types";
import {useProductVariant} from "./ProductSelection";
import {productGender,variantSize} from "@/lib/product-metadata";
export function ProductMetadata({product,locale}:{product:Product;locale:"en"|"ar"}) {
  const {variant}=useProductVariant(product);
  const gender=productGender(product);
  const label=locale==="ar"?{unisex:"للجنسين",female:"للنساء",male:"للرجال"}[gender]:{unisex:"Unisex",female:"Female",male:"Male"}[gender];
  return <p className="pdp-metadata">{[variant?.concentration,variantSize(variant),label].filter(Boolean).join(" · ")}</p>;
}
