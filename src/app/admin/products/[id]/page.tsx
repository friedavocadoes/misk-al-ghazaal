import {readProductGender} from "@/lib/product-metadata";
import { ProductNotesField } from "@/components/admin/product-notes-field";
import { assertAdminWrite } from "@/lib/admin-write";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import {
  revalidateCollectionPaths,
  revalidateHome,
  revalidateProductPaths,
  touchProduct,
} from "@/lib/revalidate";
import { AdminNav } from "@/components/admin/admin-nav";
import {
  AdminForm,
  SaveButton,
  ActionButton,
} from "@/components/admin/admin-form";
import { cleanupProductArt } from "@/lib/product-storage";
import { ProductImagesEditor } from "@/components/admin/product-images-editor";
import { NotesArtworkField } from "@/components/admin/notes-artwork-field";
import {
  SeoFields,
  readSeoFields,
  type SeoFieldValues,
} from "@/components/admin/seo-fields";
import { parseSchemaJson } from "@/lib/seo";
import { BestsellerControl } from "@/components/admin/bestseller-control";
import { ProductVariantsEditor } from "@/components/admin/product-variants-editor";
import { setProductStock } from "../option-actions";
import { logAdmin } from "@/lib/audit";

async function savePageContent(formData: FormData) {
  "use server";
  const session = await getAdminSession();
  if (!session || session.role !== "super_admin") redirect("/admin/login");
  const id = String(formData.get("id"));
  const content: Record<string, string> = {};
  for (const key of ["story", "composition", "reviews", "recommendations"]) {
    for (const suffix of ["", "_ar"])
      content[key + suffix] = String(formData.get(key + suffix) || "")
        .trim()
        .slice(0, 100);
  }
  for(const key of ["longevity","projection"]){const raw=String(formData.get(key)||"").trim();if(raw && (!/^[1-5]$/.test(raw)))throw Error("Profile scores must be between 1 and 5.");content[key]=raw;}
  const pairs=String(formData.get("pairs_with")||"").trim();if(pairs && !/^[a-z0-9,\s-]+$/.test(pairs))throw Error("Use comma-separated product slugs for pairings.");content.pairs_with=pairs.slice(0,2000);
  const db = await createClient();
  const { error } = await db
    .from("products")
    .update({ pdp_content: content })
    .eq("id", id);
  if (error)
    throw new Error(
      "Could not save page headings. Apply migration_product_page_content.sql if this field is not installed.",
    );
  await touchProduct(db, id);
  revalidatePath(`/admin/products/${id}`);
  await logAdmin(db, session, {
    category: "products",
    action: "update",
    entity: "product",
    entityId: id,
    summary: "Updated product page headings",
    details: content,
  });
}

async function saveProduct(formData: FormData) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const id = String(formData.get("id"));
  const mode = String(formData.get("bestseller_mode") || "auto");
  if (!["auto", "pinned", "excluded"].includes(mode))
    throw new Error("Invalid bestseller policy.");
  const supabase = await createClient();
  const { data: current } = await supabase
    .from("products")
    .select("auto_best_seller")
    .eq("id", id)
    .single();
  const { error: saveError } = await supabase
    .from("products")
    .update({
      title: String(formData.get("title")),
      gender: readProductGender(formData.get("gender")),
      title_ar: String(formData.get("title_ar") || "") || null,
      price: Number(formData.get("price")),
      compare_at: formData.get("compare_at")
        ? Number(formData.get("compare_at"))
        : null,
      sort: Math.trunc(Number(formData.get("sort") || 0)),
      short_desc: String(formData.get("short_desc") || "") || "",
      short_desc_ar: String(formData.get("short_desc_ar") || "") || null,
      lineup_id: String(formData.get("lineup_id") || "") || null,
      ritual_id: String(formData.get("ritual_id") || "") || null,
      featured: formData.get("featured") === "on",
      is_new: formData.get("is_new") === "on",
      is_best_seller:
        mode === "pinned" || (mode === "auto" && !!current?.auto_best_seller),
      bestseller_mode: mode,
      is_active: formData.get("is_active") === "on",
    })
    .eq("id", id);
  if (saveError) throw new Error(saveError.message);
  const { data: prod } = await supabase
    .from("products")
    .select("slug")
    .eq("id", id)
    .single();
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/admin/products");
  // PDP + listings now, no rebuild.
  const slug = (prod as { slug?: string } | null)?.slug;
  if (slug) revalidateProductPaths(slug);
  const { data: links } = await supabase
    .from("product_collections")
    .select("collection_id")
    .eq("product_id", id);
  const ids = ((links as { collection_id: string }[] | null) ?? []).map(
    (r) => r.collection_id,
  );
  if (ids.length) {
    const { data: cols } = await supabase
      .from("collections")
      .select("slug")
      .in("id", ids);
    revalidateCollectionPaths(
      ((cols as { slug: string }[] | null) ?? []).map((c) => c.slug),
    );
  }
  revalidateHome();
  await logAdmin(supabase, s, {
    category: "products",
    action: "update",
    entity: "product",
    entityId: id,
    label: String(formData.get("title")),
    summary: `Updated product details for “${String(formData.get("title"))}”`,
    details: {
      title: String(formData.get("title")),
      gender: readProductGender(formData.get("gender")),
      price: Number(formData.get("price")),
      compare_at: formData.get("compare_at")
        ? Number(formData.get("compare_at"))
        : null,
      sort: Math.trunc(Number(formData.get("sort") || 0)),
      lineup_id: String(formData.get("lineup_id") || "") || null,
      ritual_id: String(formData.get("ritual_id") || "") || null,
      featured: formData.get("featured") === "on",
      is_new: formData.get("is_new") === "on",
      is_best_seller: formData.get("is_best_seller") === "on",
      bestseller_mode: mode,
      is_active: formData.get("is_active") === "on",
    },
  });
}

async function saveProductNotes(formData: FormData) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const productId = String(formData.get("product_id"));
  const supabase = await createClient();
  // Idempotent wholesale rebuild: upsert every row (double-clicks and
  // re-saves converge instead of racing a delete + insert).
  const ids = String(formData.get("note_ids") || "")
    .split(",")
    .filter(Boolean);
  const rows = ids
    .map((noteId) => ({
      product_id: productId,
      note_id: noteId,
      kind: String(formData.get(`kind_${noteId}`) || "none"),
      position: Number(formData.get(`pos_${noteId}`) || 0),
    }))
    .filter((r) => r.kind === "top" || r.kind === "heart" || r.kind === "base");
  const keep = new Set(rows.map((r) => r.note_id));
  // Remove anything switched back to "—" first…
  const { data: current } = await supabase
    .from("product_notes")
    .select("note_id")
    .eq("product_id", productId);
  const stale = ((current as { note_id: string }[] | null) ?? [])
    .map((r) => r.note_id)
    .filter((id) => !keep.has(id));
  if (stale.length)
    await assertAdminWrite(
      supabase
        .from("product_notes")
        .delete()
        .eq("product_id", productId)
        .in("note_id", stale),
    );
  // …then upsert the rest (insert-or-update atomically per row).
  if (rows.length) {
    const { error } = await supabase
      .from("product_notes")
      .upsert(rows, { onConflict: "product_id,note_id" });
    if (error) throw new Error(error.message);
  }
  revalidatePath(`/admin/products/${productId}`);
  await touchProduct(supabase, productId);
  await logAdmin(supabase, s, {
    category: "products",
    action: "update",
    entity: "product_notes",
    entityId: productId,
    summary: `Rebuilt fragrance notes (${rows.length} assigned)`,
    details: { product_id: productId, assigned: rows },
  });
}

async function saveProductCollections(formData: FormData) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const productId = String(formData.get("product_id"));
  const supabase = await createClient();
  const keep = new Set(
    formData.getAll("collections").map(String).filter(Boolean),
  );
  const { data: current } = await supabase
    .from("product_collections")
    .select("collection_id")
    .eq("product_id", productId);
  const have = new Set(
    ((current as { collection_id: string }[] | null) ?? []).map(
      (r) => r.collection_id,
    ),
  );
  const drop = [...have].filter((id) => !keep.has(id));
  const add = [...keep].filter((id) => !have.has(id));
  if (drop.length)
    await assertAdminWrite(
      supabase
        .from("product_collections")
        .delete()
        .eq("product_id", productId)
        .in("collection_id", drop),
    );
  if (add.length) {
    await assertAdminWrite(
      supabase
        .from("product_collections")
        .insert(
          add.map((collection_id) => ({
            product_id: productId,
            collection_id,
          })),
        ),
    );
  }
  revalidatePath(`/admin/products/${productId}`);
  await touchProduct(supabase, productId);
  await logAdmin(supabase, s, {
    category: "products",
    action: "update",
    entity: "product_collections",
    entityId: productId,
    summary: `Updated collection assignments (+${add.length}/−${drop.length})`,
    details: { product_id: productId, added: add, removed: drop },
  });
}

async function saveNotesArtwork(productId: string, field: string, url: string) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  if (field !== "notes_image_desktop" && field !== "notes_image_mobile")
    throw new Error("Bad field");
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ [field]: url })
    .eq("id", productId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/products/${productId}`);
  await touchProduct(supabase, productId);
  await logAdmin(supabase, s, {
    category: "products",
    action: "update",
    entity: "product_artwork",
    entityId: productId,
    label: field,
    summary: url
      ? `Updated detailed-notes artwork (${field})`
      : `Removed detailed-notes artwork (${field})`,
    details: { product_id: productId, field, url },
  });
}

/** Gallery save: the editor uploads bytes straight to Storage from the
    browser, but the `images` array is persisted HERE so the DB write and
    the storefront revalidation can never drift apart (a failed revalidate
    after a browser-direct write is what left production PDPs stale).
    Removed files are purged from the bucket best-effort so orphans don't
    pile up — local `/products/*` fallbacks never match and are untouched. */
async function saveGallery(productId: string, images: string[]) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const supabase = await createClient();
  const { data: current } = await supabase
    .from("products")
    .select("images")
    .eq("id", productId)
    .single();
  const before = new Set(
    (current as { images?: string[] } | null)?.images ?? [],
  );
  const { error } = await supabase
    .from("products")
    .update({ images })
    .eq("id", productId);
  if (error) throw new Error(error.message);
  const orphans = await cleanupProductArt(
    supabase,
    [...before].filter((u) => !images.includes(u)),
  );
  revalidatePath(`/admin/products/${productId}`);
  await touchProduct(supabase, productId);
  await logAdmin(supabase, s, {
    category: "products",
    action: "update",
    entity: "product_gallery",
    entityId: productId,
    summary: `Saved gallery (${images.length} images${orphans.length ? `, purged ${orphans.length} orphans` : ""})`,
    details: {
      product_id: productId,
      count: images.length,
      images,
      purged: orphans.length,
    },
  });
}

/** Invisible crawler layer for the PDP (H1/meta/schema): upserted into
    page_seo, validated JSON, PDP revalidated instantly for fast scoring. */
async function saveSeo(formData: FormData) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const productId = String(formData.get("product_id"));
  const slug = String(formData.get("product_slug"));
  const supabase = await createClient();
  const f = readSeoFields(formData);
  let schemaJson: unknown = {};
  try {
    schemaJson = parseSchemaJson(f.schemaRaw);
  } catch {
    throw new Error("Schema must be valid JSON.");
  }
  const { error } = await supabase.from("page_seo").upsert(
    {
      page_type: "product",
      slug,
      h1: f.h1,
      h1_ar: f.h1_ar,
      meta_title: f.meta_title,
      meta_title_ar: f.meta_title_ar,
      meta_description: f.meta_description,
      meta_description_ar: f.meta_description_ar,
      canonical: f.canonical,
      robots: f.robots,
      og_title: f.og_title,
      og_description: f.og_description,
      og_image: f.og_image,
      schema_json: schemaJson,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "page_type,slug" },
  );
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/products/${productId}`);
  await touchProduct(supabase, productId);
  await logAdmin(supabase, s, {
    category: "seo",
    action: "update",
    entity: "page_seo",
    entityId: slug,
    label: slug,
    summary: `Saved product SEO for “${slug}”`,
    details: {
      page_type: "product",
      slug,
      h1: f.h1,
      has_meta: !!(f.meta_title || f.meta_description),
      has_schema: (() => {
        try {
          return Object.keys(parseSchemaJson(f.schemaRaw) as object).length > 0;
        } catch {
          return false;
        }
      })(),
    },
  });
}

async function moveToBin(formData: FormData) {
  "use server";
  const s = await getAdminSession();
  if (!s || s.role !== "super_admin") redirect("/admin/login");
  const id = String(formData.get("id"));
  const supabase = await createClient();
  const { data: doomed } = await supabase
    .from("products")
    .select("slug")
    .eq("id", id)
    .single();
  await assertAdminWrite(
    supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id),
  );
  revalidatePath("/admin/products");
  const dslug = (doomed as { slug?: string } | null)?.slug;
  if (dslug) revalidateProductPaths(dslug);
  revalidateHome();
  await logAdmin(supabase, s, {
    category: "products",
    action: "delete",
    entity: "product",
    entityId: id,
    label: dslug ?? id,
    summary: `Moved product “${dslug ?? id}” to the bin`,
    details: { product_id: id, slug: dslug ?? null },
  });
  redirect("/admin/products");
}

export default async function ProductDetail(props: {
  params: Promise<{ id: string }>;
}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "super_admin") redirect("/admin/orders");
  const { id } = await props.params;
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .single();
  if (!p) redirect("/admin/products");
  const { data: variants } = await supabase
    .from("variants")
    .select("*")
    .eq("product_id", id)
    .order("title");
  // SEO row may not exist yet (or the migration may be pending) — either
  // way the form renders blank instead of breaking.
  const { data: seoRow } = await supabase
    .from("page_seo")
    .select("*")
    .eq("page_type", "product")
    .eq("slug", (p as { slug: string }).slug)
    .maybeSingle();
  const [
    { data: lineups },
    { data: rituals },
    { data: allNotes },
    { data: assigned },
    { data: collections },
    { data: prodColls },
  ] = await Promise.all([
    supabase.from("lineups").select("id, title").order("sort"),
    supabase.from("rituals").select("id, title").order("title"),
    supabase.from("notes").select("id,slug,name,name_ar,color,glyph,is_active").order("name"),
    supabase
      .from("product_notes")
      .select("note_id, kind, position")
      .eq("product_id", id),
    supabase
      .from("collections")
      .select("id, title")
      .is("deleted_at", null)
      .order("sort"),
    supabase
      .from("product_collections")
      .select("collection_id")
      .eq("product_id", id),
  ]);
  const assignedMap = new Map(
    (
      (assigned as
        { note_id: string; kind: string; position: number }[] | null) ?? []
    ).map((a) => [a.note_id, a]),
  );
  const inCollections = new Set(
    ((prodColls as { collection_id: string }[] | null) ?? []).map(
      (r) => r.collection_id,
    ),
  );

  const visible = p.is_active ?? true;
  const sectionCls = "product-editor-section scroll-mt-24 border border-ink/10 bg-white p-5 md:p-6";
  const sectionHead = (n: string, title: string, hint?: string) => (
    <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-display text-lg italic text-gold">{n}</span>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {hint && (
        <span className="w-full text-sm text-ink/55">
          {hint}
        </span>
      )}
    </div>
  );

  return (
    <>
      <AdminNav email={session.email} role={session.role} />
      <div className="product-editor mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header: breadcrumb + title + live status + store link + delete */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 pb-6">
          <div className="min-w-0">
            <p className="eyebrow">
              <Link href="/admin/products" className="link-underline">
                Products
              </Link>{" "}
              / {p.slug}
            </p>
            <h1 className="mt-1 truncate font-display text-3xl md:text-4xl">
              {p.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${visible ? "border-[#1e7a46]/40 bg-[#1e7a46]/[0.07] text-[#1e7a46]" : "border-gold/50 bg-gold-wash/60 text-gold"}`}
              >
                {visible ? "Live on store" : "Paused"}
              </span>
              {p.featured && (
                <span className="border border-ink/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
                  Featured
                </span>
              )}
              {p.is_new && (
                <span className="border border-ink/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
                  New
                </span>
              )}
              {p.is_best_seller && (
                <span className="border border-ink/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso">
                  Best seller
                </span>
              )}
              <span className="text-xs text-ink/50">
                {(p.images ?? []).length} images · {(variants ?? []).length}{" "}
                variants
              </span>
              <Link
                href="/admin/stores"
                className="text-xs text-gold underline underline-offset-4"
              >
                Manage in-store availability ↗
              </Link>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <a
              href={`/product/${p.slug}`}
              target="_blank"
              rel="noreferrer"
              className="border border-ink/20 bg-white px-4 py-2 text-sm transition hover:border-ink/50"
            >
              View on store
            </a>
            <form action={moveToBin}>
              <input type="hidden" name="id" value={p.id} />
              <ActionButton danger>Delete</ActionButton>
            </form>
          </div>
        </div>

        <p className="mt-5 text-sm text-ink/60">Work through the sections below. Each section has its own save button; image uploads save separately.</p>
        <div className="mt-5 grid items-start gap-5 xl:grid-cols-[200px_1fr]">
          {/* Sticky section nav */}
          <nav
            aria-label="Sections"
            className="product-editor-nav xl:sticky xl:top-24"
          >
            <ul className="flex flex-wrap gap-1 text-sm xl:flex-col">
              {[
                ["details", "01 · Product details"],
                ["variants", "02 · Options & availability"],
                ["collections", "03 · Collections"],
                ["gallery", "04 · Photography"],
                ["fragrance", "05 · Fragrance notes"],
                ["notes-art", "06 · Notes artwork"],
                ["content", "07 · Page content"],
                ["seo", "08 · SEO"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a
                    href={`#${href}`}
                    className="block rounded-md border border-ink/10 bg-white px-3 py-2 text-espresso transition hover:border-ink/30"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid min-w-0 gap-6">
            <section id="details" className={sectionCls}>
              {sectionHead(
                "01",
                "Product details",
                "Identity, classification, copy and merchandising",
              )}
              <AdminForm action={saveProduct} success="Product details saved" className="grid gap-5 text-sm md:grid-cols-2">
                <input type="hidden" name="id" value={p.id}/>
<fieldset className="product-editor-fieldset md:col-span-2"><legend>Identity</legend><div className="grid gap-4 md:grid-cols-2"><label className="block">
                  Title (EN)
                  <input
                    name="title"
                    defaultValue={p.title}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label><label className="block">
                  Title (AR transliteration)
                  <input
                    name="title_ar"
                    defaultValue={p.title_ar ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label></div></fieldset><fieldset className="product-editor-fieldset md:col-span-2"><legend>Classification</legend><div className="grid gap-4 md:grid-cols-2"><label className="block">Audience<select name="gender" defaultValue={p.gender??""} className="mt-1 w-full border border-ink/20 px-3 py-2"><option value="">Use existing collections</option><option value="unisex">Unisex</option><option value="female">Female</option><option value="male">Male</option></select></label><label className="block">
                  Lineup
                  <select
                    name="lineup_id"
                    defaultValue={p.lineup_id ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  >
                    <option value="">— none —</option>
                    {(
                      (lineups as { id: string; title: string }[] | null) ?? []
                    ).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </label><label className="block">
                  How-to-use guide
                  <select
                    name="ritual_id"
                    defaultValue={p.ritual_id ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  >
                    <option value="">— none —</option>
                    {(
                      (rituals as { id: string; title: string }[] | null) ?? []
                    ).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </label></div></fieldset><fieldset className="product-editor-fieldset md:col-span-2"><legend>Base pricing</legend><div className="grid gap-4 md:grid-cols-2"><label className="block">
                  Price AED · option prices are managed under variants
                  <input
                    name="price"
                    readOnly={!!variants?.some((v) => v.is_active !== false)}
                    type="number"
                    step="0.01"
                    defaultValue={p.price}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label><label className="block">
                  Compare-at
                  <input
                    name="compare_at"
                    type="number"
                    step="0.01"
                    defaultValue={p.compare_at ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label></div></fieldset><fieldset className="product-editor-fieldset md:col-span-2"><legend>Product copy</legend><div className="grid gap-4 md:grid-cols-2"><label className="block md:col-span-2">
                  Short product description
                  <textarea
                    name="short_desc"
                    rows={2}
                    defaultValue={p.short_desc ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label><label className="block md:col-span-2">
                  Short description — Arabic
                  <textarea
                    name="short_desc_ar"
                    rows={2}
                    defaultValue={p.short_desc_ar ?? ""}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                </label></div></fieldset><fieldset className="product-editor-fieldset md:col-span-2"><legend>Visibility & merchandising</legend><div className="grid gap-4 md:grid-cols-2"><div className="flex flex-wrap items-center gap-x-5 gap-y-2 md:col-span-2">
                  <label className="flex cursor-pointer items-center gap-2 border border-gold/50 bg-gold-wash/60 px-3 py-1.5 font-medium">
                    <input
                      type="checkbox"
                      name="is_active"
                      defaultChecked={p.is_active ?? true}
                      className="size-4 accent-[#1c1917]"
                    />{" "}
                    Visible on store
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      name="featured"
                      defaultChecked={p.featured}
                      className="size-4 accent-[#1c1917]"
                    />{" "}
                    Featured
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      name="is_new"
                      defaultChecked={p.is_new}
                      className="size-4 accent-[#1c1917]"
                    />{" "}
                    New
                  </label>
                  <BestsellerControl
                    key={`${p.bestseller_mode}:${p.is_best_seller}`}
                    mode={
                      p.bestseller_mode ??
                      (p.is_best_seller ? "pinned" : "auto")
                    }
                    checked={p.is_best_seller}
                    automatic={p.auto_best_seller ?? false}
                    score={Number(p.demand_score ?? 0)}
                  />
                </div><label className="block md:col-span-2">
                  Manual ranking adjustment
                  <input
                    name="sort"
                    type="number"
                    step="1"
                    defaultValue={p.sort ?? 0}
                    className="mt-1 w-full border border-ink/20 px-3 py-2"
                  />
                  <span className="mt-1 block text-xs text-ink/50">
                    Lower values appear earlier. Zero adds no manual adjustment; bestseller priority, customer demand and sales also affect the order.
                  </span>
                </label></div></fieldset><div className="product-editor-save md:col-span-2"><SaveButton>Save product details</SaveButton></div>
              </AdminForm>
            </section>

            <section id="variants" className={sectionCls}>
              {sectionHead(
                "02",
                "Options & availability",
                "Concentration, quantity, option prices and manual availability",
              )}
              <AdminForm
                action={setProductStock}
                success="Availability updated"
                className={`mb-5 flex flex-wrap items-center justify-between gap-4 rounded-md border p-4 ${p.out_of_stock?"border-red-200 bg-red-50/40":"border-ink/10 bg-cream/50"}`}
              >
                <input type="hidden" name="product_id" value={p.id} />
                <input
                  type="hidden"
                  name="out_of_stock"
                  value={p.out_of_stock ? "false" : "true"}
                />
                <div>
                  <p className="text-sm font-medium">
                    {p.out_of_stock
                      ? "Manually marked out of stock"
                      : "Available"}
                  </p>
                  <p className="mt-1 text-xs text-ink/55">
                    Mark the product unavailable without tracking inventory quantities.
                  </p>
                </div>
                <ActionButton>
                  {p.out_of_stock
                    ? "Mark available"
                    : "Mark product out of stock"}
                </ActionButton>
              </AdminForm>
              <ProductVariantsEditor
                defaultUnit={/bakhoor|dukhoon|dukhoor|incense/i.test(p.title)?"gm":"ml"}
                concentrations={(await supabase.from("product_concentrations").select("name").order("name")).data?.map(s=>s.name)??[]}
                productId={p.id}
                variants={variants ?? []}
                price={p.price}
              />
            </section>

            <section id="collections" className={sectionCls}>
              {sectionHead("03", "Collections", "Where this product is listed")}
              <AdminForm
                action={saveProductCollections}
                success="Collections saved"
                className="text-sm"
              >
                <input type="hidden" name="product_id" value={p.id} />
                <div className="grid max-h-56 gap-1 overflow-y-auto border border-ink/10 p-3 sm:grid-cols-2">
                  {(
                    (collections as { id: string; title: string }[] | null) ??
                    []
                  ).map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2.5 px-2 py-1.5 transition hover:bg-sand/60"
                    >
                      <input
                        type="checkbox"
                        name="collections"
                        value={c.id}
                        defaultChecked={inCollections.has(c.id)}
                        className="size-4 accent-[#1c1917]"
                      />
                      {c.title}
                    </label>
                  ))}
                </div>
                <SaveButton className="mt-4 w-full">
                  Save collections
                </SaveButton>
              </AdminForm>
            </section>

            <section id="gallery" className={sectionCls}>
              {sectionHead(
                "04",
                "Photography",
                "Drag-drop · arrows reorder · first is primary",
              )}
              <ProductImagesEditor
                productId={p.id}
                slug={p.slug}
                initial={p.images ?? []}
                save={saveGallery}
              />
            </section>

            <section id="fragrance" className={sectionCls}>
              {sectionHead(
                "05",
                "Fragrance notes",
                "Search, select and assign notes to a stage",
              )}
              <AdminForm
                action={saveProductNotes}
                success="Notes saved"
                className="text-sm"
              >
                <input type="hidden" name="product_id" value={p.id} />
                <ProductNotesField
                  key={JSON.stringify(Array.from(assignedMap.values()))}
                  notes={
                    (allNotes ?? []) as {
                      id: string;
                      name: string;
                      color: string;
                      is_active?: boolean;
                    }[]
                  }
                  initial={Array.from(assignedMap.values())}
                />
                <SaveButton className="mt-4 w-full">Save notes</SaveButton>
              </AdminForm>
            </section>

            <section id="notes-art" className={sectionCls}>
              {sectionHead(
                "06",
                "Detailed-notes artwork",
                "Desktop + mobile pair",
              )}
              <div className="grid gap-4 md:grid-cols-2">
                <NotesArtworkField
                  productId={p.id}
                  slug={p.slug}
                  field="notes_image_desktop"
                  label="Desktop"
                  initial={p.notes_image_desktop ?? ""}
                  save={saveNotesArtwork}
                />
                <NotesArtworkField
                  productId={p.id}
                  slug={p.slug}
                  field="notes_image_mobile"
                  label="Mobile"
                  initial={p.notes_image_mobile ?? ""}
                  save={saveNotesArtwork}
                />
              </div>
            </section>

            <section id="content" className={sectionCls}>
              {sectionHead("07", "Page content", "Optional headings, scent profile and product pairings")}
              <p className="mt-2 mb-5 text-sm text-ink/60">
                Optional per-product wording. Leave blank for defaults. Edit the
                descriptions in Product details; composition in Fragrance notes; artwork in Notes artwork;
                ritual content in Catalog → Rituals.
              </p>
              <details className="product-editor-advanced"><summary>Show page content settings</summary><AdminForm
                action={savePageContent}
                className="grid gap-4 md:grid-cols-2"
              >
                <input type="hidden" name="id" value={id} />
                {[
                  ["story", "The story"],
                  ["composition", "The composition"],
                  ["reviews", "Reviews"],
                  ["recommendations", "You may also adore"],
                ].flatMap(([key, label]) =>
                  ["", "_ar"].map((suffix) => (
                    <label key={key + suffix} className="text-sm">
                      {label}
                      {suffix ? " — Arabic" : ""}
                      <input
                        name={key + suffix}
                        maxLength={100}
                        dir={suffix ? "rtl" : undefined}
                        defaultValue={p.pdp_content?.[key + suffix] ?? ""}
                        placeholder={suffix ? "Default Arabic heading" : label}
                        className="mt-1 w-full border border-ink/20 px-3 py-2"
                      />
                    </label>
                  )),
                )}
                {["longevity","projection"].map(key=><label key={key} className="text-sm">{key} · 1–5 (blank = hide)<input name={key} min="1" max="5" step="1" type="number" defaultValue={p.pdp_content?.[key]??""} className="mt-2 w-full border border-ink/20 p-3"/></label>)}<label className="text-sm md:col-span-2">Layering / pairing products (comma-separated slugs)<input name="pairs_with" defaultValue={p.pdp_content?.pairs_with??""} className="mt-2 w-full border border-ink/20 p-3"/></label><SaveButton>Save page content</SaveButton>
              </AdminForm>
            </details></section>

            <section id="seo" className={sectionCls}>
              {sectionHead(
                "08",
                "SEO",
                "H1 · meta · schema — never visible on page",
              )}
              <details className="product-editor-advanced"><summary>Show search engine settings</summary><AdminForm
                action={saveSeo}
                success="SEO saved"
                className="grid gap-4 text-sm md:grid-cols-2"
              >
                <input type="hidden" name="product_id" value={p.id} />
                <input type="hidden" name="product_slug" value={p.slug} />
                <SeoFields
                  initial={(seoRow ?? null) as SeoFieldValues | null}
                />
                <SaveButton className="md:col-span-2">Save SEO</SaveButton>
              </AdminForm>
            </details></section>
          </div>
        </div>
      </div>
    </>
  );
}
