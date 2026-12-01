"use client";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import { useCatalog } from "./runtime";
import { useLocale, fmt } from "./providers";
import { money } from "../lib/format";
import type { Product } from "../lib/commerce/types";
import { EmptyState } from "./ui/empty-state";
import { IconClose } from "./ui/icons";
import { AddToBag } from "./add-to-bag";
function notesOf(p: Product) {
  return p.notes;
}

export function Compare() {
  const { getProducts, getProduct, settings } = useCatalog();
  const { t, locale, href } = useLocale();
  const c = t.more.compare;
  const router = useRouter();
  const params = useSearchParams();
  const slugs = (params.get("items") ?? "")
    .split(",")
    .filter(Boolean)
    .slice(0, 3);
  const items = slugs.flatMap((s) => getProduct(s) ?? []);
  const options = getProducts().filter(
    (p) => p.category !== "bakhoor" && !slugs.includes(p.slug),
  );
  const setSlugs = (next: string[]) =>
    router.replace(
      href(`/compare${next.length ? `?items=${next.join(",")}` : ""}`),
      { scroll: false },
    );
  const rows: { key: keyof typeof c.rows; val: (p: Product) => string }[] = [
    { key: "price", val: (p) => money(p.price, locale) },
    {
      key: "type",
      val: (p) => t.concentrations[p.concentration] ?? p.concentration,
    },
    { key: "size", val: (p) => p.size ?? c.unknown },
    { key: "for", val: (p) => t.gender[p.gender] },
    {
      key: "line",
      val: (p) => (p.line ? t.lines[p.line] : t.lines["misk-al-gazaal"]),
    },
    { key: "top", val: (p) => notesOf(p)?.top.join(", ") ?? c.unknown },
    { key: "heart", val: (p) => notesOf(p)?.heart.join(", ") ?? c.unknown },
    { key: "base", val: (p) => notesOf(p)?.base.join(", ") ?? c.unknown },
    {
      key: "longevity",
      val: (p) =>
        p.profile ? t.ux.longevityScale[p.profile.longevity - 1] : c.unknown,
    },
    {
      key: "projection",
      val: (p) =>
        p.profile ? t.ux.projectionScale[p.profile.projection - 1] : c.unknown,
    },
  ];
  const visibleRows = rows.filter(
    (row) =>
      settings.features.scentProfile ||
      !["longevity", "projection"].includes(row.key),
  );
  return (
    <div className="compare">
      {items.length < 3 && (
        <div className="field compare-add">
          <label htmlFor="cmp-add">{c.add}</label>
          <select
            id="cmp-add"
            className="input"
            value=""
            onChange={(e) =>
              e.target.value && setSlugs([...slugs, e.target.value])
            }
          >
            <option value="">{c.choose}</option>
            {options.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {items.length === 0 ? (
        <EmptyState title={c.empty} />
      ) : (
        <div className="compare-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{c.title}</span>
                </th>
                {items.map((p) => (
                  <th key={p.slug} scope="col">
                    <div className="compare-head">
                      <button
                        type="button"
                        className="icon-btn compare-remove"
                        aria-label={`${c.remove}: ${p.name}`}
                        onClick={() =>
                          setSlugs(slugs.filter((s) => s !== p.slug))
                        }
                      >
                        <IconClose />
                      </button>
                      <span className="compare-media">
                        {p.images[0] && (
                          <Image src={p.images[0]} alt="" fill sizes="200px" />
                        )}
                      </span>
                      <Link
                        href={href(`/${p.route}/${p.slug}`)}
                        className="compare-name"
                      >
                        {p.name}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => (
                <tr key={r.key}>
                  <th scope="row">{c.rows[r.key]}</th>
                  {items.map((p) => (
                    <td key={p.slug}>{r.val(p)}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">
                  <span className="sr-only">{t.product.addToBag}</span>
                </th>
                {items.map((p) => (
                  <td key={p.slug}>
                    {p.inStock ? (
                      <AddToBag
                        slug={p.slug}
                        className="btn btn-primary btn-sm"
                      />
                    ) : (
                      <span className="muted">{t.ux.soldOut}</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
