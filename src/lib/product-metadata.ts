import type { Product, Variant } from "./types";

export const CONCENTRATION_ALIASES: Record<string, string> = {
  edp: "Eau de Parfum", edt: "Eau de Toilette", edc: "Eau de Cologne",
  extrait: "Extrait de Parfum", "extrait de parfum": "Extrait de Parfum",
  "eau de parfum":"Eau de Parfum", "eau de toilette":"Eau de Toilette", "eau de cologne":"Eau de Cologne", "eau fraîche":"Eau Fraîche",
};
export function normalizeConcentration(value: unknown): string {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (text.length > 80 || /[<>\x00-\x1f]/.test(text)) throw new Error("Concentration must be plain text, up to 80 characters.");
  const key = text.toLowerCase();
  return Object.hasOwn(CONCENTRATION_ALIASES,key) ? CONCENTRATION_ALIASES[key] : text;
}
export function readProductGender(value: unknown) {
  const gender = String(value ?? "");
  if (!gender) return null;
  if (gender !== "unisex" && gender !== "female" && gender !== "male") throw new Error("Choose a valid audience.");
  return gender;
}
export function readProductQuantity(form: FormData) {
  const raw = form.get("quantity_value") ?? form.get("capacity_ml");
  const value = raw ? Number(raw) : null;
  const unit = String(form.get("quantity_unit") || "ml");
  if (!["ml", "gm"].includes(unit) || (value !== null && (!Number.isFinite(value) || value <= 0 || value > 100000))) throw new Error("Choose ml or gm and a positive quantity, up to 100,000.");
  return { value, unit: unit as "ml" | "gm" };
}
export function variantSize(variant?: Variant): string {
  const amount = variant?.quantityValue ?? variant?.capacityMl;
  return amount ? `${amount}${variant?.quantityUnit ?? "ml"}` : "";
}
export function productGender(product: Product) {
  if (product.gender) return product.gender;
  const male = product.categorySlugs.includes("for-him"), female = product.categorySlugs.includes("for-her");
  return male && !female ? "male" : female && !male ? "female" : "unisex";
}
