"use client";
import { useEffect } from "react";
import { trackProduct } from "@/lib/analytics/client";
import {usePrivacyChoice} from "@/lib/analytics/consent-client";
export function ProductView({
  slug,
  title,
  price,
}: {
  slug: string;
  title: string;
  price: number;
}) {
  const choice=usePrivacyChoice();
  useEffect(() => {
    const timer = setTimeout(() => {
      trackProduct({
        product_id: slug,
        product_name: title,
        product_price: price,
      });
      window.dispatchEvent(
        new CustomEvent("analytics-product-view", {
          detail: { product_id: slug, product_name: title, price, quantity: 1 },
        }),
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [slug, title, price, choice]);
  return null;
}
