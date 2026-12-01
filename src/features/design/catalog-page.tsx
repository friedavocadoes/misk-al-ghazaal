import { getPageSeo } from "@/lib/seo";
import { notFound } from "next/navigation";
import {
  getProducts,
  getProductsByCollection,
  getLineups,
  getCollectionBySlug,
  searchCatalog,
} from "@/lib/store";
import { toDesignProduct } from "./lib/catalog";
import { getDict } from "./lib/i18n";
import { Listing } from "./components/listing";
import { SplitHeading } from "./components/motion/split-heading";
import { Link } from "@/i18n/navigation";
import { tx } from "@/lib/i18n";
export type Query = Record<string, string | string[] | undefined>;
export async function CatalogPage({
  locale,
  query = {},
  category,
  line,
  collection,
  title,
}: {
  locale: "en" | "ar";
  query?: Query;
  category?: string;
  line?: string;
  collection?: string;
  title?: string;
}) {
  const pageSeo = await getPageSeo(
    query.q ? "search" : "collection",
    query.q ? "" : (line ?? collection ?? category ?? "all"),
  );
  const t = getDict(locale);
  const q = typeof query.q === "string" ? query.q : "";
  let products = q
    ? await searchCatalog(q)
    : collection
      ? await getProductsByCollection(collection)
      : await getProducts();
  if (
    collection &&
    collection !== "all" &&
    !products.length &&
    !(await getCollectionBySlug(collection))
  )
    notFound();
  if (line) {
    const lines = await getLineups();
    const match = lines.find((l) => l.slug === line);
    if (!match && line !== "misk-al-gazaal") notFound();
    title = match ? tx(match.title, match.titleAr, locale) : "Misk Al Gazaal";
    products = products.filter((p) =>
      line === "misk-al-gazaal" ? !p.lineupSlug : p.lineupSlug === line,
    );
  }
  if (typeof query.note === "string")
    products = products.filter((p) =>
      p.notes.some((n) => n.slug === query.note),
    );
  if (typeof query.ritual === "string")
    products = products.filter((p) => p.ritualId === query.ritual);
  if (typeof query.lineup === "string")
    products = products.filter((p) => p.lineupSlug === query.lineup);
  if (query.sale === "1")
    products = products.filter(
      (p) => p.compareAtPrice && p.compareAtPrice > p.price,
    );
  let design = products.map((p, i) => ({
    ...toDesignProduct(p, locale, i),
    locale,
  }));
  if (category) {
    if (!["perfumes", "oud", "bakhoor", "body-spray"].includes(category))
      notFound();
    design = design.filter((p) => p.category === category);
    title = t.categories[category as keyof typeof t.categories].title;
  }
  const value = (k: string) =>
    typeof query[k] === "string" ? (query[k] as string) : undefined;
  return (
    <>
      <header className="container page-head">
        <SplitHeading as="h1" className="h1" onScroll={false}>
          {tx(pageSeo?.h1 ?? "", pageSeo?.h1Ar, locale) ||
            title ||
            (q ? `${t.search.results}: ${q}` : t.shop.all)}
        </SplitHeading>
        <p className="finder-prompt">
          {t.finder.prompt}{" "}
          <Link href="/scent-finder" className="link">
            {t.finder.nav}{" "}
            <span className="dir-arrow" aria-hidden>
              →
            </span>
          </Link>
        </p>
      </header>
      <Listing
        products={design}
        init={{
          sort: value("sort") === "popular" ? "best-selling" : value("sort"),
          q,
          gender: value("gender"),
          price: value("price"),
          family: value("family"),
          category,
          line: undefined,
        }}
        lockCategory={!!category}
      />
    </>
  );
}
