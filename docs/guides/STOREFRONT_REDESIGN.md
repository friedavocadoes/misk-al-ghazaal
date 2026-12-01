# Storefront redesign — 1 December 2026

The live Next 16 app retains its Supabase services and customer identity. The supplied reference project has been removed after integration. The app has no runtime dependency on that directory. Its fonts, visual assets, GSAP motion, logo transitions, gallery, cards, listing interactions and Lenis tuning have been adapted into `src/features/design`. Prototype accounts, orders, product snapshots and subscription functions are not used.

## Database deployment requirement

Apply `supabase/migration_storefront_redesign.sql` **after the existing migrations and before enabling the redesigned production checkout**. It is appended to `supabase/bootstrap-order.json`. Use the existing SQL Editor deployment process. Do not run schema.sql, seed.sql, or any reset script on the existing shop.

The migration was exercised twice in disposable PostgreSQL. This development session does not apply SQL to the live Supabase project or send real messages, payments or orders.

The migration adds the singleton `storefront_settings` table with public read and super-admin write policies. It makes perfume and sample availability manual, retaining historical columns and foreign keys for compatibility. Variants remain real options with their original IDs, images, prices, names, concentrations, capacities and SKU. `variants.stock` is normalized to NULL and cannot be made numeric by an older writer. No numerical quantities are reserved, decremented or restored. `products.out_of_stock`, product/variant activation and `samples.active` still control orderability. The payment/coupon/referral and exactly-once order workflow is retained. A missing checkout RPC now fails visibly instead of taking the old nontransactional fallback.

## Where to edit

| Surface | Editor |
| --- | --- |
| Shipping fee, optional free delivery threshold, minimum order, delivery and returns copy, Dubai dispatch cutoff | Setup → Storefront pricing, features & content |
| New homepage sections: visibility, order, series photography and ritual product picks | Same storefront settings page |
| English/Arabic UI and new design copy | Searchable bilingual copy editor on the storefront settings page |
| Hero, brand and menu banners; desktop/mobile media, copy, order and visibility | Existing Banners workspace |
| Supported homepage copy, primary manual/collection carousel and visibility | Existing Homepage editor |
| Product options, prices, gallery, brief notes, detailed notes artwork, rituals, manual out-of-stock | Existing Product and library editors |
| Optional longevity/projection scores and pairing product slugs | Product → Storefront page content |
| Product interest/demand ranking, reviews, coupons, referrals, samples | Existing editors and analytics |
| Physical stores and product/store assignments | Existing Stores editor |
| Articles | Existing Blogs editor; new `/journal` discovery links to the real records |
| SEO titles, descriptions, H1 and schemas | Existing SEO editor / staff edit bar |

Shipping is authoritative in `quoteBag`; cart, checkout, product promises and announcements read the same settings. An enabled free-delivery threshold of zero means always free; turning the option off charges the configured delivery fee. Minimum order applies to merchandise before shipping. It does not invent a stock limit. The existing maximum of 20 per bag line remains an input/order-size guard.

Gift wrapping has an editable `/gift-wrap` information page. Its planned price is stored for future development; it is **not** charged. Gift cards, press and discovery-set concepts are optional information pages, disabled by default. They have no simulated redemption, balance, booking or order submission. Corporate enquiries go through the original working multistep contact workflow. Optional profile, pairing, recently-viewed and dispatch displays can be turned off.

No mobile-code authentication or new login method was added. Email/Google login, signup consent, password recovery, account ownership, saved addresses, cart synchronization and wishlist persistence keep their existing backend contracts. Checkout retains the original map-based address selection and payment integrations. Newsletter keeps email → name → actual API submission. Customer communication begins at the same existing staff-controlled order stages.

## Privacy and measurements

`misk-privacy-v1`, its opt-out flow, cookie expiry and cleanup, server consent checks and footer settings dialog are retained. No prototype marketing pixels or `mag-consent` state is installed. Email and WhatsApp preferences remain distinct and private preference/order links retain their existing response headers and tracking exclusion.

The real cart still emits the existing interest/analytics events. Purchases are recorded by the checkout/payment server, not a confirmation page. The new bag/shop/lineup/Originales paths are recognized by the existing contextual survey rules. Ranked products use the existing manual/demand/sales ranking and real note assignments; no generic note pyramids or demo ratings are shown.

## Preserved contact and scent finder

The original contact page, topic branches, reference-number submission, magnetic cards and envelope choreography remain. Only its presentation is adapted to the new palette, font and rounded forms.

The original finder is preserved at `docs/design-archives/scent-finder/HANDOFF.md`, with exact pre-change source, complete CSS, third-party implementation, local assets, checksums, behavior specification and an AI implementation prompt. The adjacent ZIP is portable. It does not contain secrets or a live customer/catalog dump. Remote Supabase artwork/data must be exported separately when needed. Archived code is excluded from compilation; it is not a second active application.

## URLs and cache freshness

English and Arabic still use next-intl and the existing session-refresh proxy. Existing product, collection, account, checkout, invoice, private order, preference and mail links remain supported. The new visual destinations include `/shop`, `/bag`, `/our-house`, `/journal`, `/stores`, `/scent-finder`, and `/collections/[lineup]`. Originales retains its complete pre-redesign MAG Parfum capsule at `/originales` and its established product URLs; its GSAP ScrollSmoother and chrome are isolated from the main storefront Lenis runtime. Localized invalidation helpers also invalidate the corresponding new aliases. The sitemap follows public destinations and feature visibility.

## Verification

Use `npm run build` for production/generation checks and `npm test` for the Node regression suite. SQL tests can be enabled with `ANALYTICS_PGLITE_MODULE` pointing to an installed `@electric-sql/pglite` module. The new SQL regression checks migration replay, old pending payment holds, manual availability, option ownership, exact prices, sample availability, settings access and payment idempotency.

The optional `tests/redesign.browser.cjs` uses Playwright against a running local app. It does not submit an order, payment, review, newsletter or contact message. Set `REDESIGN_PLAYWRIGHT_MODULE` to the Playwright package if installed outside this repo, and optionally `REDESIGN_QA_URL` / `REDESIGN_BROWSER_CHANNEL`.

Admin/customer edits and real provider callbacks should receive staging acceptance testing after the migration and before production release. Do not infer that a local build has changed deployed data or enabled a merchant payment method.

## V2 corrections

Lenis observes the growing body instead of the fixed-height root; shared overlay locks clean up on route departure. Broad font-size inheritance was removed so statement text retains the reference scale, while auth/checkout use smaller local form scales. Home navigation is transparent over the hero at the top, and banner alignment spans the actual hero grid.

The full Originales collection/PDP/chrome/motion implementation is restored from `ad1dc03`; the current manual-availability model and shared backend services are retained. Collection aliases enter the capsule. Main-store entry links show a subtle hover/focus notice. Contact starts at the bento grid under a compact heading, with readable WhatsApp styling, full-width channel cards and gentle envelope background transitions. Standard product pages show at most one representative note per tier beside the title, with one detailed notes destination.

`tests/redesign-v2.browser.cjs` verifies wheel scrolling to the footer, streamed/late content, auth sizing, contact contrast and card widths, Originales isolation and aliases, notes, checkout and mobile overflow. It uses a guest cart and submits no real order or message.

## Reference homepage follow-up

The homepage renders only the supplied layout, ending with gifting, marquee and footer. Additional legacy CMS sections are no longer appended. Their database records are preserved. Arabian Ritual uses the reference's three real backend products by default; Setup → Storefront → Ritual product slugs changes the room/clothes/skin selection. Blank selects the defaults. The mosaic, step focus, rail, real AED prices and shared-cart bundle action remain connected; unavailable products disable the bundle. The hero fills the dynamic viewport below the announcement band, including after announcement dismissal. Hovering the transparent header reveals its normal background; Oud is in Perfumes → Discover.

## Account and navigation performance

Login now returns to an explicit or remembered shopping path (including filters and Arabic), with the localized homepage as fallback. The overview uses a single card grid, a clean profile surface and top-positioned sign-out. Subpages use a compact menu. Contact has its own loading boundary and no redirect on its public URL; Account, Shop, Checkout and info routes also have dedicated skeletons.

Public catalog joins run concurrently. Anonymous catalog and chrome data reuse a 60-second, tag-invalidated cache; administrator changes expire the corresponding cache immediately through the existing revalidation helpers. Verified user sessions remain request-scoped, and orders, profiles, permissions, consent, and authoritative quote/checkout reads are excluded from the persistent cache. Staff tools stream separately from the public page.

Warm local development checks for Shop/Contact changed from roughly 2–3 seconds to about 0.6–0.8 seconds for navigation/DOM readiness; these are local observations, not production latency guarantees. Account visual tests use invented data, alongside EN/AR return-target and Google callback security regressions; they do not submit a real sign-in, profile edit or order.

## Checkout presentation

Delivery address cards and the searchable country/emirate controls use distinct rounded surfaces. The delivery/payment transition animates, announces and focuses the new heading, bringing it into view through the active scroll system. Payment methods precede visible backend offers, referral codes and secure provider fields. `CheckoutOffers` exposes public offers and their generated conditions, minimum-order requirements, manual codes, server-confirmed application/removal/errors and loading retry. Existing quote, account eligibility, map ownership, payment limits and provider callbacks are retained. Shared buttons, address-book controls and coupon tickets use the same visual language, with Originales excluded from the light-store button treatment.

`tests/checkout-design.browser.cjs` exercises these interactions with invented profile/coupon/quote fixtures and real public product identity. Order submissions are blocked; it performs no real payment or customer-data edit.

## Active theme and product details

Edit `src/app/globals.css` for the current teal/ivory/champagne palette, font stacks, type scale, spacing, radii and motion tokens. This is the only locale-layout CSS entry point. It imports `src/styles/storefront.css` (main presentation), `storefront-surfaces.css` (connected functional surfaces), `product.css` (main PDP details), and `legacy.css` (shared/admin/Originales compatibility rules). The app-owned React implementation remains in `src/features/design`; it is not a separate project or the removed reference folder.

Main PDP detail sections use compact spacing and rounded current-theme composition/store/review panels; the duplicate story is removed in favour of Details. Brief-note hover only highlights the note. Reviews follow related products and sit directly before recently viewed. Backend notes artwork, library assignments, retail-store assignments, review moderation and submission behavior are unchanged. Originales keeps its independent capsule presentation. The original finder handoff in `docs/design-archives` remains preserved.

## Loading sequence

The initial loader is rendered by the locale document before async storefront bootstrap, with a tiny head bootstrap and critical inline CSS. It dismisses as soon as the main shell/skeleton exists and never opens again on client navigation. Route loading boundaries then own pending page data. It retains the supplied animated calligraphy loader, its120px artwork,1.2-second intro/click skip and0.5-second brand fade. It does not wait for all page images. A fail-open timeout and no-JavaScript fallback preserve access if hydration stalls. Originales retains its isolated loading presentation. Verification: `tests/loading-flow.browser.cjs`.

Language switching uses next-intl links with explicit locales so the saved locale cookie changes alongside the URL. The generic button reset is scoped to the storefront body; admin uses its existing button utilities. Regression: `tests/locale-admin.browser.cjs`.

## Scrolling performance

The navbar uses section-boundary observation instead of a layout/paint hit-test on each scroll frame. The reference Lenis settings, reveal animations, sticky layouts and inverse header colours are retained. Hero video, slideshow progress and zoom pause out of view or in hidden tabs; reduced-motion visitors get posters without video. Product hover images load on intent, with the primary image retained until the alternate loads. Repeated product links no longer prefetch every destination as the grid scrolls into view. Image optimization is intentionally disabled (`images.unoptimized=true`) because the Vercel quota is exhausted; images use direct source URLs. Keep this setting unless the user explicitly authorizes a change.

Historical measurements below included image optimization, which has since been reverted at the user’s request. The remaining scroll fixes are retained; these numbers are not a re-benchmark of the current unoptimized configuration.

A controlled production-build comparison (1440×900, Chromium/Edge,4x CPU throttling, matching down/up gestures) measured:

| Surface | Scroll JavaScript before | After | Header hit-tests before → after |
| --- | --- | --- | --- |
| Home |1.387s |0.790s |131 →6 |
| Shop |1.881s |0.844s |271 →1 |
| Tested standard product |1.250s |0.669s |213 →1 |

Normal-speed runs recorded no JavaScript long tasks over50ms on those routes. A few home rendering frames were still slower; hardware, media decoding, browser state and cold image optimization affect frame timings. These figures describe the test, not a universal frame-rate guarantee. Changes require the normal production deployment before affecting the live site.

Use `scripts/profile-storefront-scroll.cjs` with `REDESIGN_PLAYWRIGHT_MODULE`, `SCROLL_PROFILE_BASE`, `SCROLL_PROFILE_CPU` and `SCROLL_PROFILE_OUTPUT` to reproduce. Run `tests/scroll-performance.browser.cjs` against the preview for functional performance regressions. No production data is modified.

A follow-up normal-speed home trace located the remaining large gaps in GPU/Dawn worker tasks (about124–131ms in the headless graphics environment). In that trace, the largest JavaScript FunctionCall was4.4ms, Paint1.4ms and Layout0.84ms. This separates the removed main-thread bottlenecks from graphics-driver/shader costs without attributing the original user report to their device.
