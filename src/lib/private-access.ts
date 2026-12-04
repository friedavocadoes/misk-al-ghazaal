import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/service";

/** Per-request verified identity. A URL token is a locator, never authorization. */
export const privateViewer = cache(async function privateViewer() {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) return null;
  const { data: profile, error: roleError } = await client.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (roleError) return null;
  return { id: user.id, email: user.email_confirmed_at ? user.email?.trim().toLowerCase() || null : null, superAdmin: profile?.role === "super_admin" };
});
export type PrivateViewer = NonNullable<Awaited<ReturnType<typeof privateViewer>>>;

export async function preferenceAccess(token: string, viewer: PrivateViewer) {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  if (viewer.superAdmin) return true;
  if (!viewer.email) return false;
  const { data, error } = await createAdminClient().from("customer_leads").select("email").eq("preference_token", token).maybeSingle();
  // Phone-only guest links cannot establish account ownership from a typed phone number.
  return !error && data?.email?.trim().toLowerCase() === viewer.email;
}

export function ownsPrivateOrder(viewer: PrivateViewer, order: { user_id?: string | null; email?: string | null }) {
  if (viewer.superAdmin) return true;
  if (order.user_id) return order.user_id === viewer.id;
  return !!viewer.email && order.email?.trim().toLowerCase() === viewer.email;
}
