import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service";
import { privateViewer, ownsPrivateOrder } from "@/lib/private-access";
import { validOrderToken } from "@/lib/order-access-shared";
export async function POST(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (req.headers.get("origin") &&
      req.headers.get("origin") !== new URL(req.url).origin)
  )
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  const viewer = await privateViewer();
  if (!viewer) return NextResponse.json({ error: "login" }, { status: 401, headers });
  try {
    if (Number(req.headers.get("content-length")) > 1024)
      return NextResponse.json(
        { error: "Invalid request" },
        { status: 400, headers },
      );
    const body = await req.json();
    if (!validOrderToken(body.token))
      return NextResponse.json(
        { error: "Link unavailable" },
        { status: 404, headers },
      );
    const db = createAdminClient();
    const { data: link, error } = await db
      .from("order_access_links")
      .select("order_id")
      .eq("token", body.token)
      .maybeSingle();
    if (error) throw error;
    if (!link)
      return NextResponse.json(
        { error: "Link unavailable" },
        { status: 404, headers },
      );
    const { data: order, error: orderError } = await db
      .from("orders")
      .select("user_id,email,deleted_at")
      .eq("id", link.order_id)
      .single();
    if (orderError) throw orderError;
    if (!order || order.deleted_at)
      return NextResponse.json(
        { error: "Order unavailable" },
        { status: 410, headers },
      );
    if (!ownsPrivateOrder(viewer, order)) return NextResponse.json({ error: "Order unavailable" }, { status: 404, headers });
    const saved = order.user_id === viewer.id;
    return NextResponse.json({ saved, owned: !!order.user_id, preview: viewer.superAdmin && !saved }, { headers });
  } catch {
    return NextResponse.json(
      { error: "Could not save this order. Please try again." },
      { status: 503, headers },
    );
  }
}
