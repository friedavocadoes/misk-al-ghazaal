"use client";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/lib/types";
import { Carousel } from "@/features/design/components/home/carousel";
import { ProductCard } from "@/components/product/ProductCard";
export function SectionHeading({
  eyebrow,
  title,
  link,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  link?: { label: string; href: string };
  align?: "left" | "center";
}) {
  return (
    <div className={`section-head${align === "center" ? " center" : ""}`}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="h2">{title}</h2>
      </div>
      {link && (
        <Link className="link" href={link.href}>
          {link.label}
        </Link>
      )}
    </div>
  );
}
export function ProductCarousel({
  eyebrow,
  title,
  products,
  viewAllHref,
}: {
  eyebrow?: string;
  title: string;
  products: Product[];
  viewAllHref?: string;
}) {
  const t = useTranslations("Common");
  return (
    <section className="section-sm">
      <Carousel
        label={title}
        head={
          <>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="h2">{title}</h2>
            {viewAllHref && (
              <Link href={viewAllHref} className="btn btn-secondary">
                {t("viewAll")}
              </Link>
            )}
          </>
        }
      >
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </Carousel>
    </section>
  );
}
