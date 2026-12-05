import {parseDeliveryWindowLines} from "@/lib/checkout-delivery-options";
import {DEFAULT_RITUAL_SLUGS} from "@/features/design/lib/config";
import { DesignCopyEditor } from "@/components/admin/design-copy-editor";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-auth";
import { createClient } from "@/lib/supabase/server";
import { getStorefrontSettings } from "@/lib/storefront-settings";
import {
  normalizeStorefrontSettings,
  STOREFRONT_FEATURES,
} from "@/lib/storefront-settings-model";
import { revalidateNavigation } from "@/lib/revalidate";
import { logAdmin } from "@/lib/audit";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminForm, SaveButton } from "@/components/admin/admin-form";

async function save(form: FormData) {
  "use server";
  const session = await getAdminSession();
  if (session?.role !== "super_admin")
    throw Error("Administrator access required.");
  const numeric = [
    "shippingFee",
    "freeShippingMinimum",
    "minimumOrderValue",
    "giftWrapPrice",
  ];
  for (const k of numeric)
    if (
      !Number.isFinite(Number(form.get(k))) ||
      Number(form.get(k)) < 0 ||
      Number(form.get(k)) > 1000000
    )
      throw Error("Enter valid nonnegative prices and thresholds.");
  let content: unknown;
  try {
    content = JSON.parse(String(form.get("content") || "{}"));
  } catch {
    throw Error("Content overrides must be valid JSON.");
  }
  if (
    !content ||
    typeof content !== "object" ||
    Array.isArray(content) ||
    Object.values(content).some((v) => typeof v !== "string") ||
    JSON.stringify(content).length > 100000
  )
    throw Error("Use a JSON object of text values (maximum 100 KB).");
  for (const [key, value] of form.entries())
    if (key.startsWith("content_"))
      (content as Record<string, string>)[key.slice(8)] = String(value).slice(
        0,
        20000,
      );
  for (const key of [
    "series",
    "best",
    "wearers",
    "story",
    "ritual",
    "lines",
    "prices",
    "gifts",
    "trust",
  ])
    (content as Record<string, string>)[`home.${key}.enabled`] = String(
      form.has(`home_${key}`),
    );
  const config = normalizeStorefrontSettings({
    ...Object.fromEntries(form),
    ...Object.fromEntries(numeric.map((k) => [k, Number(form.get(k))])),
    deliveryTimeWindows: parseDeliveryWindowLines(String(form.get("deliveryTimeWindows")??"")),
    freeShippingEnabled: form.has("freeShippingEnabled"),
    showDeliveryPromise: form.has("showDeliveryPromise"),
    dispatchCutoffHour:
      form.get("dispatchCutoffHour") === ""
        ? null
        : Number(form.get("dispatchCutoffHour")),
    features: Object.fromEntries(
      STOREFRONT_FEATURES.map((k) => [k, form.has(`feature_${k}`)]),
    ),
    content,
  });
  const db = await createClient();
  const { error } = await db
    .from("storefront_settings")
    .upsert({ id: 1, config, updated_at: new Date().toISOString() });
  if (error)
    throw Error(
      `Could not save settings. Apply migration_storefront_redesign.sql. ${error.message}`,
    );
  await logAdmin(db, session, {
    category: "homepage",
    action: "update",
    entity: "storefront_settings",
    entityId: "1",
    summary: "Updated storefront pricing, features and content",
    details: { config },
  });
  revalidateNavigation();
  revalidatePath("/admin/settings/storefront");
}

export default async function Settings() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "super_admin") redirect("/admin/orders");
  const s = await getStorefrontSettings();
  const input =
    "mt-2 block w-full rounded border border-ink/20 bg-white p-3 text-sm";
  return (
    <>
      <AdminNav email={session.email} role={session.role} />
      <div className="admin-workspace admin-legacy">
        <h1 className="text-3xl">Storefront rules & design content</h1>
        <p className="mt-3 text-sm">
          Prices are in AED. Changes control the storefront, product delivery
          copy and authoritative checkout pricing.
        </p>
        <AdminForm action={save} className="mt-8 space-y-8">
          <section className="admin-panel">
            <h2 className="text-xl">Shipping & minimum order</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {(
                [
                  ["shippingFee", "Delivery fee"],
                  ["freeShippingMinimum", "Free delivery from subtotal"],
                  [
                    "minimumOrderValue",
                    "Minimum merchandise subtotal to place an order (0 = none)",
                  ],
                ] as const
              ).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    className={input}
                    name={k}
                    type="number"
                    min="0"
                    max="1000000"
                    step="0.01"
                    required
                    defaultValue={s[k]}
                  />
                </label>
              ))}
              <label className="flex items-center gap-3">
                <input
                  name="freeShippingEnabled"
                  type="checkbox"
                  defaultChecked={s.freeShippingEnabled}
                />
                Offer free delivery when the threshold is met (0 = always free)
              </label>
            </div>
          </section>
          <section className="admin-panel">
            <h2 className="text-xl">Product delivery & returns promises</h2>
            <label className="mt-5 block">Preferred delivery times (one per line: id | English label | Arabic label)<textarea name="deliveryTimeWindows" rows={5} className={input} defaultValue={s.deliveryTimeWindows.map(w=>`${w.id} | ${w.label} | ${w.labelAr}`).join("\n")}/></label><p className="mt-2 text-xs text-ink/60">These are time preferences, not promised delivery days. Leave empty to hide the picker. Checkout gifting can be enabled or disabled under features.</p>
            <label className="mt-4 flex gap-3">
              <input
                name="showDeliveryPromise"
                type="checkbox"
                defaultChecked={s.showDeliveryPromise}
              />
              Show delivery / returns messages under products
            </label>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {(
                [
                  ["deliveryText", "Delivery message · English"],
                  ["deliveryTextAr", "Delivery message · Arabic"],
                  ["returnsText", "Returns message · English"],
                  ["returnsTextAr", "Returns message · Arabic"],
                ] as const
              ).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <textarea className={input} name={k} defaultValue={s[k]} />
                </label>
              ))}
              <label>
                Dispatch cut-off hour · Dubai (blank = hide)
                <input
                  name="dispatchCutoffHour"
                  type="number"
                  min="0"
                  max="23"
                  defaultValue={s.dispatchCutoffHour ?? ""}
                  className={input}
                />
              </label>
            </div>
          </section>
          <section className="admin-panel">
            <h2 className="text-xl">Gift wrapping information page</h2>
            <p className="mt-2 text-sm">
              This is an information page for further development. No wrapping
              charge is collected until a fulfillment workflow is implemented.
            </p>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <label>
                Planned gift wrapping price
                <input
                  className={input}
                  name="giftWrapPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={s.giftWrapPrice}
                />
              </label>
              {(
                [
                  ["giftWrapTitle", "Title · English"],
                  ["giftWrapTitleAr", "Title · Arabic"],
                  ["giftWrapBody", "Description · English"],
                  ["giftWrapBodyAr", "Description · Arabic"],
                ] as const
              ).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <textarea className={input} name={k} defaultValue={s[k]} />
                </label>
              ))}
            </div>
          </section>
          <section className="admin-panel">
            <h2 className="text-xl">Optional design features</h2>
            <p className="mt-2 text-sm">
              Disabled features disappear from navigation and their pages are
              unavailable (the gift-wrap information page remains available for
              preview). Features requiring a new operational integration remain
              disabled by default.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {STOREFRONT_FEATURES.map((k) => (
                <label key={k} className="flex gap-3">
                  <input
                    type="checkbox"
                    name={`feature_${k}`}
                    defaultChecked={s.features[k]}
                  />
                  {k.replace(/([A-Z])/g, " $1")}
                </label>
              ))}
            </div>
          </section>
          <section className="admin-panel">
            <h2 className="text-xl">New homepage layout</h2>
            <p className="mt-3 text-sm">
              The existing Homepage editor still controls section content,
              manual product carousels, banners, story and visibility. These
              controls manage the new design additions.
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {[
                "series",
                "best",
                "wearers",
                "story",
                "ritual",
                "lines",
                "prices",
                "gifts",
                "trust",
              ].map((k) => (
                <label key={k} className="flex gap-3">
                  <input
                    type="checkbox"
                    name={`home_${k}`}
                    defaultChecked={s.content[`home.${k}.enabled`] !== "false"}
                  />
                  {k}
                </label>
              ))}
            </div>
            <label className="mt-5 block">
              Section order
              <input
                className={input}
                name="content_home.order"
                defaultValue={
                  s.content["home.order"] ||
                  "series,best,wearers,story,ritual,lines,prices,gifts,trust"
                }
              />
            </label>
            <label className="mt-5 block">
              Ritual product slugs (comma-separated, in room / clothes / skin
              order)
              <input
                className={input}
                name="content_home.ritualSlugs"
                defaultValue={s.content["home.ritualSlugs"] || DEFAULT_RITUAL_SLUGS.join(",")}
              />
            </label>
            {[
              "gazaal",
              "noorjes",
              "misk-al-gazaal",
              "originales",
              "bakhoor",
            ].map((k) => (
              <div key={k} className="mt-5 grid gap-4 md:grid-cols-2">
                <label>
                  {k} · image path or URL
                  <input
                    className={input}
                    name={`content_series.${k}.image`}
                    defaultValue={s.content[`series.${k}.image`] || ""}
                  />
                </label>
                <label>
                  {k} · featured product slug
                  <input
                    className={input}
                    name={`content_series.${k}.product`}
                    defaultValue={s.content[`series.${k}.product`] || ""}
                  />
                </label>
              </div>
            ))}
          </section>
          <section className="admin-panel">
            <h2 className="text-xl">New design copy & imagery</h2>
            <p className="mt-3 text-sm leading-7">
              Banners, products, notes, rituals, stores, SEO and homepage order
              still use their existing editors. Optional overrides below support
              dictionary paths (for example <code>home.bestTitle.en</code>),{" "}
              <code>series.gazaal.image</code>, <code>home.ritualSlugs</code>{" "}
              (comma-separated product slugs),{" "}
              <code>page.our-house.body.en</code>, and{" "}
              <code>page.glossary.body.en</code>. Use .ar for Arabic. Image
              values must be local paths or HTTPS URLs. Product profile fields
              live in the product editor.
            </p>
            <DesignCopyEditor initial={s.content} />
          </section>
          <SaveButton>Save storefront rules</SaveButton>
        </AdminForm>
      </div>
    </>
  );
}
