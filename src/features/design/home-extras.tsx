import { DesignImage as Image } from "@/features/design/components/media";
import { Link } from "@/i18n/navigation";
import type { HomepageSection } from "@/lib/store";
import {
  getProductsBySlugs,
  getProductsByCollection,
  getApprovedReviews,
} from "@/lib/store";
import { toDesignProduct } from "./lib/catalog";
import { ProductCard } from "./components/product-card";
import { Carousel } from "./components/home/carousel";
import { Reveal } from "./components/motion/reveal";
import { INSTAGRAM_URL } from "@/lib/site";
import { getBlogs, blogUrl } from "@/lib/blogs";
import { ProductTabs } from "@/components/blocks/ProductCarousel";
import { tx } from "@/lib/i18n";
/** Existing CMS sections retain a visible destination in the new design. */
export async function HomeExtras({
  sections,
  locale,
}: {
  sections: HomepageSection[];
  locale: "en" | "ar";
}) {
  const primaryCarousel = sections.find(
    (s) => s.kind === "products_carousel",
  )?.id;
  return (
    <>
      {await Promise.all(
        sections
          .filter((s) => s.active !== false)
          .map(async (s) => {
            const title = tx(s.title, s.titleAr, locale),
              eyebrow = tx(s.eyebrow, s.eyebrowAr, locale),
              cfg = s.config ?? {};
            if (s.kind === "products_carousel") {
              if (s.id === primaryCarousel) return null;
              const products =
                cfg.mode === "manual"
                  ? await getProductsBySlugs(cfg.slugs ?? [])
                  : await getProductsByCollection(cfg.collection ?? "all");
              return (
                <section key={s.id} className="section-sm">
                  <Carousel
                    label={title}
                    head={
                      <>
                        <p className="eyebrow">{eyebrow}</p>
                        <h2 className="h2">{title}</h2>
                      </>
                    }
                  >
                    {products.slice(0, cfg.limit ?? 8).map((p, i) => (
                      <ProductCard
                        key={p.id}
                        product={toDesignProduct(p, locale, i)}
                      />
                    ))}
                  </Carousel>
                </section>
              );
            }
            if (s.kind === "image_banner" || s.kind === "parallax_cta")
              return (
                <section key={s.id} className="section-sm container">
                  <Link
                    href={cfg.href ?? "/shop"}
                    className="design-cms-banner"
                  >
                    {cfg.src && (
                      <Image
                        src={cfg.src}
                        alt={title}
                        width={1600}
                        height={800}
                        sizes="100vw"
                      />
                    )}
                    <div>
                      <p className="eyebrow">{eyebrow}</p>
                      <h2 className="h2">{title}</h2>
                      {cfg.cta && (
                        <span className="btn btn-primary">
                          {tx(cfg.cta, cfg.ctaAr, locale)}
                        </span>
                      )}
                    </div>
                  </Link>
                </section>
              );
            if (s.kind === "dual_feature")
              return (
                <section key={s.id} className="section-sm container">
                  <Reveal className="cards-2">
                    {(["left", "right"] as const).map((side) => {
                      const text =
                        side === "left"
                          ? tx(cfg.leftTitle ?? "", cfg.leftTitleAr, locale)
                          : tx(cfg.rightTitle ?? "", cfg.rightTitleAr, locale);
                      const image =
                        side === "left" ? cfg.leftSrc : cfg.rightSrc;
                      return (
                        <Link
                          key={side}
                          className="article-card"
                          href={
                            (side === "left" ? cfg.leftHref : cfg.rightHref) ??
                            (side === "left" ? "/shop" : "/private-label")
                          }
                        >
                          {image && (
                            <Image
                              src={image}
                              alt=""
                              width={800}
                              height={800}
                              sizes="50vw"
                            />
                          )}
                          <h2 className="h2">
                            {text ??
                              (side === "left"
                                ? "Misk Al Gazaal"
                                : "Private Label")}
                          </h2>
                        </Link>
                      );
                    })}
                  </Reveal>
                </section>
              );
            if (s.kind === "testimonials") {
              const pool = await getProductsByCollection("all");
              const reviews = (
                await Promise.all(
                  pool.slice(0, 12).map((p) => getApprovedReviews(p.id, 1)),
                )
              ).flat();
              if (!reviews.length) return null;
              return (
                <section key={s.id} className="section-sm container">
                  <h2 className="h2">{title}</h2>
                  <div className="cards-3">
                    {reviews.slice(0, 3).map((item) => (
                      <blockquote className="article-card" key={item.id}>
                        <p>{item.body || item.title}</p>
                        <cite>
                          {item.authorName ||
                            (locale === "ar" ? "عميل" : "Customer")}
                        </cite>
                      </blockquote>
                    ))}
                  </div>
                </section>
              );
            }
            if (s.kind === "product_tabs") {
              const [best, newest, featured] = await Promise.all([
                getProductsByCollection("best-sellers"),
                getProductsByCollection("new-arrivals"),
                getProductsByCollection("all"),
              ]);
              return (
                <ProductTabs
                  key={s.id}
                  eyebrow={eyebrow}
                  title={title}
                  tabs={[
                    {
                      value: "best",
                      label: locale === "ar" ? "الأكثر رواجاً" : "Best sellers",
                      products: best.slice(0, 8),
                    },
                    {
                      value: "new",
                      label: locale === "ar" ? "وصل حديثاً" : "New arrivals",
                      products: newest.slice(0, 8),
                    },
                    {
                      value: "featured",
                      label: locale === "ar" ? "مختارات" : "Featured",
                      products: featured.filter((p) => p.featured).slice(0, 8),
                    },
                  ]}
                />
              );
            }
            if (s.kind === "blog_grid") {
              const posts = await getBlogs();
              return (
                <section key={s.id} className="section-sm container">
                  <h2 className="h2">{title}</h2>
                  <div className="cards-3">
                    {posts.slice(0, cfg.limit ?? 3).map((p) => (
                      <Link
                        href={blogUrl(p)}
                        className="article-card"
                        key={p.id}
                      >
                        <h3 className="h3">{p.title}</h3>
                        <p>{p.excerpt}</p>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            }
            if (s.kind === "instagram") {
              const products = await getProductsByCollection("all");
              return (
                <section key={s.id} className="section-sm container">
                  <p className="eyebrow">{eyebrow}</p>
                  <h2 className="h2">{title}</h2>
                  <a
                    href={INSTAGRAM_URL}
                    className="link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Instagram
                  </a>
                  <div className="cards-3">
                    {products.slice(0, 3).map((p) =>
                      p.images[0] ? (
                        <a
                          href={INSTAGRAM_URL}
                          key={p.id}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Image
                            src={p.images[0]}
                            alt={p.title}
                            width={600}
                            height={600}
                            sizes="33vw"
                          />
                        </a>
                      ) : null,
                    )}
                  </div>
                </section>
              );
            }
            return null;
          }),
      )}
    </>
  );
}
