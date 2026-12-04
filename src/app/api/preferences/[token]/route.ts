import { privateViewer, preferenceAccess } from "@/lib/private-access";
import { createAdminClient } from "@/lib/supabase/service";
import { validPreferenceToken } from "@/lib/leads";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (req.headers.get("origin") !== new URL(req.url).origin)
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const viewer = await privateViewer();
  if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const { token } = await params;
  if (!await preferenceAccess(token, viewer)) return Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!validPreferenceToken(token))
    return Response.json({ error: "Invalid link" }, { status: 404 });
  try {
    const raw = await req.text();
    if (raw.length > 1024) throw Error("Request too large");
    const b = JSON.parse(raw);
    if (
      [b.emailPromo, b.waOrders, b.waPromo].some((v) => typeof v !== "boolean")
    )
      throw Error("Choose your preferences");
    const { error } = await createAdminClient().rpc(
      "save_owned_communication_preferences",
      {
        p_actor: viewer.id,
        p_token: token,
        p_email_promo: b.emailPromo,
        p_wa_orders: b.waOrders,
        p_wa_promo: b.waPromo,
      },
    );
    if (error) throw Error("Could not save preferences. Try again.");
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Could not save" },
      { status: 400 },
    );
  }
}
