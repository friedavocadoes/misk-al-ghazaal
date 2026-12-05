// Tap supplies the exact public association-file contents for the merchant.
// Serving the file does not replace domain registration with Tap/Apple.
export async function GET() {
  const contents = process.env.TAP_APPLE_PAY_DOMAIN_ASSOCIATION;
  if (!contents || contents.trim().length < 64 || /^\s*</.test(contents)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(contents, { headers: {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600",
  } });
}
