import "server-only";
import { cache } from "react";
import { createPublicClient } from "./supabase/public";
import { normalizeStorefrontSettings } from "./storefront-settings-model";
export const getStorefrontSettings = cache(async () => {
  const { data, error } = await createPublicClient()
    .from("storefront_settings")
    .select("config")
    .eq("id", 1)
    .maybeSingle();
  // Read fallback only for pending schema deployment. Other failures must surface.
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw error;
  return normalizeStorefrontSettings(data?.config);
});
