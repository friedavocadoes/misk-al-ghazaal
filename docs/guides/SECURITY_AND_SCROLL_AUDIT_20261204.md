# Access and scrolling audit — 4 December 2026

## Deployment status

The code and SQL in this checkout are changes for deployment, not a claim that the live website or database has already been updated. Apply `supabase/migration_access_hardening_20261204.sql` in the Supabase SQL Editor **before deploying this release**, after the preceding migrations in `bootstrap-order.json`. It is transactional and repeatable; it does not delete customers or change their roles. The workspace has application API credentials but no SQL connection or management credential with which to apply this migration. Do not run the fresh-project bootstrap over an existing database.

Review existing staff assignments against your known staff list after applying it: the old profile policy could have allowed a customer to change their own role. This audit did not exploit the production policy or establish that anyone has done so. Verify project-level Auth settings, redirect allowlists, staff MFA, bucket settings, secrets and any dashboard-only SQL against your live configuration; repository inspection cannot establish those settings.

Email/password signup must require email confirmation in the production Supabase Auth configuration. The ownership checks rely on verified Auth email, not on a freely entered address; an auto-confirm configuration would undermine that assumption. Trusted OAuth providers must also verify email ownership.

## Findings and changes

| Finding | Protection in this release |
| --- | --- |
| Preference tokens were bearer credentials, including anonymous writes and one-click unsubscribe | Page, data getter and both POST endpoints require a verified-email owner or database-backed super admin. Other accounts get unavailable/404; guests must sign in. Tokens are locators only. |
| Guest order tokens exposed delivery information and could transfer an unowned order to another account through a browser cookie | Order page, access API and payment receipt/status check the owner. Existing account-bound orders require the exact user ID. An unowned order requires its verified Auth email. Token-based claiming is disabled in both application and SQL; verified-email claiming remains. |
| Profile RLS restricted rows but did not restrict protected columns | Revoke broad INSERT/UPDATE/DELETE, grant only editable profile columns, and add a protected-field trigger. Direct role/email/referral-counter changes fail. Profile reads narrow to self or super admin. Repair the profile-email mirror from Auth and sync future Auth email changes so lead-sync triggers cannot target a stale/forged email. Trusted service operations still manage roles. |
| SECURITY DEFINER functions could inherit public execution, including old maintenance helpers | Revoke PUBLIC/anon/authenticated execution and grant service-role execution. Retain authenticated execution only for audited role predicates, banner reorder, retail assignment and own-address deletion. Revoke PUBLIC function execution in default privileges for the migration owner. |
| Paused/bin products and inactive options were filtered by the UI rather than their original database policies | Public product, variant, collection, article, note and assignment policies now filter unpublished rows. Admin search uses a separately authorized service snapshot; authorization runs before cache reads. Public product resolution and quote calculation also reject paused data. |
| Own-review updates could set approval directly | Direct review mutations are revoked. The existing authenticated review API uses the server client and resets `approved=false`; super-admin moderation remains through the gated server actions. |
| Typed WhatsApp numbers and lead-phone fallbacks could manipulate an existing contact | SQL refuses a phone associated with another account and refuses adopting an existing unowned contact without support verification. The new actor-bound preference RPC verifies the Auth email and only updates the actor's associated WhatsApp account; customer preference pages do not expose fallback phone consent flags. A new typed number is still self-reported contact data, not phone-ownership verification. No SMS login was added. |
| Some account mutations lacked an explicit origin check | Added same-origin guards to address edits/deletion, order-support requests, admin audit events, image conversion and checkout. Authorization and ownership checks remain required independently of origin. |
| Public DTOs/error responses included more than display data | Public runtime/cards omit ranking inputs and warehouse SKU. Public catalog, search, country and coupon database failures return generic errors. The service client is explicitly server-only. |
| Raw HTML/JSON-LD rendering could turn stored content into executable markup | Escape `<` in the shared JSON-LD script serializer; sanitize product details, ritual HTML and admin welcome-mail preview with the existing rich-text allowlist. Blog HTML already uses that sanitizer. |

An unpredictable token is not inherently an exploitable authentication bug when intentionally used as an unsubscribe capability. This release deliberately replaces that former product policy with the requested authenticated ownership policy. New promotional mail no longer advertises RFC8058 anonymous one-click POST support; its preference link opens the authenticated management page. Phone-only guest preference tokens require super-admin support because a typed phone cannot prove ownership.

## Access matrix and route review

| Surface | Access |
| --- | --- |
| `/preferences/[token]`, `/api/preferences/[token]`, legacy `/unsubscribe` | Verified lead email owner or super admin; no anonymous token access |
| `/orders/[token]`, `/api/orders/access` | Exact bound account, verified matching email for unowned orders, or super admin; no token-based ownership transfer |
| `/api/orders/[id]/invoice` | Exact account owner or super admin; no anonymous download |
| `/account/*`, `/api/account/profile`, order support and review prompts | Authenticated user; row queries use session user ID, not a client-supplied owner ID |
| `/api/whatsapp/preferences` | Verified customer session; account ID comes from Auth; SQL guards cross-account phone associations |
| Payment status/receipt/resume | Payment proof plus authenticated owner or super admin; staff sandbox stays bound to its initiating staff account. Signed provider webhook still settles guest payments independently. Guest status UI offers sign-in and preserves the payment attempt without starting a second charge. |
| `/admin/*` server pages/actions and admin APIs | Server-verified role. Customer-management/leads/catalog/security settings require super admin. Existing `orders` staff retain their explicitly authorized internal order operations; content editors retain their scoped blog/SEO operations. Neither receives the customer-facing preference-token bypass. |
| `/api/admin/orders*`, analytics/export, product export, notifications, lead template, edit target, hero video, audit log | Reviewed explicit session/role checks; anonymous denial exercised in browser checks for the read APIs |
| `/api/search/{index,suggest}?scope=admin` | Super admin, including cache-hit paths; public scope excludes paused products |
| `/api/catalog`, products, public search, countries, samples, advertised coupons, quote | Intentionally public merchandising/checkout data. Product descriptions, published images and prices cannot be made secret while rendering a public shop. Personal coupons/redemptions and account data remain scoped. |
| Contact/newsletter, guest star ratings, analytics collect/survey | Public intake contracts, not customer-directory APIs. Existing throttling, validation, consent and server-side identity rules retained. Guest stars are still a public voting feature and are not proof of a purchase. |
| Payment/WhatsApp webhooks and notification/WhatsApp workers | Signature or configured worker secret; these service integrations cannot require an interactive shopper login |
| Direct Supabase REST/RPC/Storage | RLS, column privileges and explicit function grants provide the boundary independently of Next.js. Invoice bucket is private; public catalog/avatar artwork is intentionally public. |

No customer/admin data should be placed in the public catalog cache. Existing private paths retain no-referrer/no-store/noindex headers and analytics path redaction. API authorization does not rely on hiding navigation links or on Origin headers alone.

## Scrolling changes

- Ordinary storefront wheel/touch scrolling is native. Lenis' non-passive wheel interception and JavaScript-driven scroll position are removed. The exported `SmoothScroll` component now only refreshes visual ScrollTrigger measurements on route changes. Drawers still use the existing scoped scroll locks. Originales' separate historical capsule remains isolated.
- Keep the supplied visual choreography, lazy secondary product images, offscreen video pause and observer-driven header themes. Fixed-size product image wells use `content-visibility:auto` so offscreen image descendants can skip rendering without changing row dimensions or hiding text from Find.
- Disable automatic viewport route prefetch on repeated homepage merchandising links as well as product cards; scrolling past a tile must not hydrate many destination payloads.
- Analytics still collects the same events and ranking signals. Its synchronous cookie work takes one cookie snapshot, refreshes session expiry at most once a minute and only computes attribution when missing. Scroll/pointer activity handlers only update timestamps; they do not send a request for each event.
- `images.unoptimized:true` remains enabled. Large originals increase network, decoding and GPU texture costs, even when JavaScript is fast. The eventual alternative can be pre-generated responsive WebP/AVIF uploads or a suitable image service; this release does not silently enable Vercel optimization or replace live media.

## Verification and limits

`tests/access-hardening.test.cjs` exercises anonymous/unverified/wrong-owner/owner/super-admin rules and runs the actual SQL twice in disposable PGlite. It tests direct role/email/counter updates, protected reads, public function execution, review-approval mutation, unpublished catalog rows and cross-account WhatsApp contacts. Existing SQL suites cover orders, payment reconciliation, coupons, analytics and consent. This is a database regression fixture, not a dump or clone of production.

`tests/private-access.browser.cjs` checks anonymous API denial and login redirects with invented tokens, plus continued public catalog access. `tests/scroll-performance.browser.cjs` checks native desktop/mobile scrolling, absence of blocking global wheel/touch listeners, footer reachability, bounded header hit tests, paused offscreen video, reduced motion and direct image loading. No real sign-ins, messages, order placement, preference changes or private-token probing are used in browser QA.

`scripts/profile-storefront-scroll.cjs` profiles production home/shop/PDP with analytics consent enabled, intercepting analytics collect/survey requests so QA does not write to the real database. It reports JavaScript, style/layout work, long tasks and frame gaps at normal and 4× CPU throttling. Headless frame timing includes rendering/compositor limitations and raw-media work; it is not a universal FPS guarantee. Do not compare these results to the older December 1 optimizer-enabled numbers as if only one variable changed.

Further deployment validation is required against real authorized owner/staff sessions and live project privileges. No finite source audit guarantees an absolutely vulnerability-free site or smooth frames on every device/network. Public intake abuse protection and media budgeting remain operational concerns.

Recorded verification: production build and TypeScript passed; ESLint passed for changed TypeScript files; 181 automated tests passed, one optional browser-dependent test skipped. Desktop/mobile V2, scroll/media and anonymous private-access browser regressions passed. The final actor-bound preference RPC was additionally exercised in PGlite for wrong-owner rejection and isolation from a lead's fallback phone.

Clean production profile (no competing build/test/browser jobs; same direct-source images and consented client trackers):

| Route | Normal-speed scroll JS total | JS long tasks >50 ms | 4× CPU scroll JS total | Largest 4× long task |
| --- | ---: | ---: | ---: | ---: |
| Home | 208.6 ms | 0 | 589.9 ms | 170 ms |
| Shop | 55.8 ms | 0 | 308.3 ms | 109 ms |
| Tested PDP | 78.7 ms | 0 | 325.8 ms | 86 ms |

Each measurement covers the script's down/up gesture sequence, not a single frame. Theme hit tests were 6/1/1 at normal speed and 7/1/1 at 4× CPU. Frame gaps still occurred in the headless rendering measurements (largest normal-speed gaps roughly 215/439/238 ms), so these results establish bounded JavaScript/scroll-listener work, **not** elimination of all rendering stutter. Large direct media and browser/device rendering behavior remain relevant.

## Primary references

- [OWASP: broken object-level authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/) — verify authorization for each requested object, not merely the existence of a session/token.
- [Chrome: wheel scrolling intervention](https://developer.chrome.com/blog/scrolling-intervention-2/) and [passive event listeners](https://developer.chrome.com/docs/lighthouse/best-practices/uses-passive-event-listeners) — avoid making native scrolling wait for cancelable main-thread handlers.
- [web.dev: optimize long tasks](https://web.dev/articles/optimize-long-tasks) — keep interaction work bounded and measure the remaining main-thread tasks.
- [React performance tracks](https://react.dev/reference/dev-tools/react-performance-tracks) and [useDeferredValue](https://react.dev/reference/react/useDeferredValue) — profile commits and defer expensive interactive renders where relevant; memoization alone cannot fix browser image decoding or paint costs.
