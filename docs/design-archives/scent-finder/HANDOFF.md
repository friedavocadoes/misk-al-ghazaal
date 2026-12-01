# Original Find Your Scent — exact preservation and implementation handoff

Captured on 2026-12-01 before the storefront redesign. This is the **old** Misk Al Ghazaal scent journey, intentionally preserved with its original typography, colours, wording, styling, interactions and ranking behaviour. It is separate from `new_design/components/scent-finder.tsx`, which is a different quiz and is **not** the design requested for reuse.

The archive contains direct design/source files, not merely a textual description. `source/` retains original repository-relative paths. `scent-finder.exact.css` is the exact dedicated finder CSS extracted from the original full `source/src/app/globals.css`. `manifest.sha256.json` records the size and SHA-256 of every archived source, asset and handoff file. `verify-archive.mjs` checks that inventory without contacting any service. `scent-finder-preserved.zip` is the portable bundle beside this folder's parent directory.

## What to give the implementing AI

Supply this complete directory (or its ZIP), especially:

1. `source/src/components/sections/ScentJourney.tsx` — exact screen/state/markup source.
2. `scent-finder.exact.css` and `source/src/app/globals.css` — exact dedicated rules and full original style context, including shared ProductCard rules.
3. `source/src/components/sections/BackgroundCubesGrid.tsx` — the actual interactive Three.js implementation, including shaders and cleanup. Do not substitute a picture, generic particles, gradient mesh or a different cube grid.
4. `source/src/lib/scent-matching.ts` and `source/tests/scent-matching.test.cjs` — exact ranking and its regressions.
5. `source/src/components/product/ProductCard.tsx`, its transitive dependencies and `source/public/` — exact results-card presentation and local media/fallback assets.
6. `source/src/app/[locale]/layout.tsx` — original English/Arabic fonts and global locale setup.
7. The implementation prompt at the end of this file.

The snapshot is a reference package rather than a second independently deployed store. It intentionally includes adapters referencing this shop's Supabase/auth/cart environment. Replace those adapters when porting to the other website. **Do not copy database credentials, customer records, or live tracking into the other website.** No `.env` or node_modules is included. Supabase-backed note artwork and catalog records are not exported by this code snapshot; see the data section below.

## Exact user journey and state machine

The component takes `notes: Note[]` and `products: Product[]` from the server. Initial state is `step=0`, `audience=null`, `selected=[]`, `query=""`. There is no introductory Start screen, OTP/login step, mood, occasion, budget, skin-versus-home question, progress percentage, quiz modal, URL persistence, or AI-generated recommendation. The three steps are **You → The notes → Your scents**.

### Shared page framing

- Full white page, `min-height:100svh`, isolated stacking context, clipped overflow; desktop padding `0 24px 110px`, mobile `0 16px 65px`.
- Large centered opening text: eyebrow **The scent alchemist**, then the two-line H1 **A little instinct. / A scent that’s yours.**, followed by **Follow your senses. Let the notes lead.** Arabic strings are hardcoded alongside English inside the original component. Copy them as supplied.
- Intro desktop padding `280px 0 64px`; mobile `145px 8px 45px`. Desktop H1 `clamp(36px,4.5vw,66px)`, weight 300, line-height 1.12, tracking -.055em; second line muted taupe. Mobile H1 38px.
- The original route is an overlay-header path (see `source/src/lib/header-style.ts`): the header reserves no ordinary top gap on the finder. When reusing another site's header, retain the composition's intended clear space above the intro; do not accidentally add a second header spacer. Original `SiteHeader.tsx` and storefront layout are provided as integration references, not a requirement to replace the other site's chrome.
- Stage max width 850px; results max width 1160px. Stage scroll margin 110px desktop / 90px mobile.
- Step indicator is three labels with circular `01`, `02`, `03`. Current step uses dark fill and white numerals; completed indicators display a check. Indicator labels themselves are not clickable. Current step has `aria-current="step"`.
- One glass panel holds each step; the content is keyed by `step` so each screen replays the original entrance animation. Back/Next controls live inside the panel, separated by a fine top rule.

### Step 0: audience

Heading **Who is this scent for?**; description **Start with the way you wear it.** Three equal-width audience cards in one row: **For him / Quiet presence**, **For her / Individual expression**, **Unisex / Without boundaries**. Each card contains three crossing CSS elliptical orbits, a label and a circular selection/check mark. The second and third orbit groups are rotated 40deg and -30deg; this is CSS, not a 3D model.

Clicking a card selects audience but **does not advance**. It updates `aria-pressed`, the muted background tint and the selected card fill/border. Audience colours are men `#8099b2`, women `#bd8996`, unisex `#a88b70`. Hover raises the card 4px unless reduced motion is on. The **Choose your notes** button remains disabled until an audience is chosen. Initial action footer also reads **A few choices. Beautiful possibilities.** (hidden on mobile). There is no Back button on this step.

### Step 1: notes

Heading **What draws you in?**; description **Choose one to three notes. Trust your instinct.** Search input says **Search the entire note library**. Counter is `N / 3` in a polite live region and LTR even in Arabic.

The library is the union of:

1. all notes supplied through the note library, keyed by slug;
2. any product-assigned note whose slug was absent from that library.

Count a note once per product even if a product lists it more than once. Sort by usage count descending, then original English name alphabetically. With empty/whitespace search show only the first **12** notes. With a query, search **the full union**, matching case-insensitive substrings across English name, Arabic name and slug. Search is instant and local after the server has supplied catalog data; it is not an API call per keystroke and has no debounce. Show all matches, not just twelve. With a query, display `X notes found`; with no matches, show **No note found. Try another name.**

Tiles use uploaded botanical note artwork, the original `NoteGlyph` renderer and the translated name. Clicking toggles a slug. A maximum of three slugs may be chosen; once three are selected, unselected tiles become disabled at .35 opacity while selected ones remain clickable. Selected notes display above the grid as removable chips with the same artwork, label and X. Their display order follows library order, not click order. Selection is retained while searching and while going back.

Desktop note grid: 4 equal columns, 8px gaps, tile min height 125px, glyph 65px. Mobile <=767px: 3 columns, min height 110px, glyph 52px. Tiles are white translucent surfaces with 12px corners and white borders; selected border is `#9d8c72`. Do not replace this with coloured circular note dots.

**Back** returns to audience preserving choices. **Reveal my scents** is disabled until at least one note is selected. The UI and toggle guard both enforce the three-note maximum.

### Step 2: results

Heading **Meet your next signature.**; description **From our collection, guided by your choices.** Show audience and chosen-note chips centered above up to six genuine catalog products. Each result is the original shared `ProductCard`, including product navigation, wishlist, variant-aware bag/buy actions and honest availability/rating data. No fabricated match percentages or review counts.

Above each product display **H of N notes** if overlap exists. A product outside the requested audience with note overlap additionally says **Beyond your first preference**. A zero-overlap result says **Something to explore**, explicitly distinguishing fallback exploration from a match. An empty catalog renders **New discoveries are on their way. Explore the collection**, linking to the actual collection path.

Desktop results: three columns with `28px 20px` gaps. Mobile: two columns, `25px 12px` gaps, glass side padding/border removed and inner border pseudo-element hidden. Articles animate with 90ms stagger.

The cube field is **unmounted** on results and replaced by the exact CSS spotlight gradients. Results panel loses backdrop blur/shadow and uses a lighter white surface. **Back** returns to notes without losing selections. **Begin again** resets audience, selections and search, then returns to audience. The original quiz does not persist through reload.

### Navigation and focus

Every step change sets the new step, then on the next animation frame focuses the H2 with `preventScroll:true` and scrolls `#scent-stage` to block-start. Use smooth scroll normally and instant scroll when `prefers-reduced-motion:reduce` matches. H2 has `tabIndex=-1`. Buttons are native `type=button`; selection uses `aria-pressed`; notes/search have explicit accessible labels; decorative orbit/art/canvas is hidden from assistive technology. Arrow icons reverse via RTL CSS. The original archived implementation does not add dialog focus trapping because this is an ordinary page, not a modal.

## Appearance and exact movement

Use the source CSS verbatim; the numbers below help verify the port, not replace the file.

- English font: **Inter**, from `next/font/google`, latin subset, display swap, CSS variable `--font-sans`. Display/body both use Inter. **Do not use Playfair**: historical repository comments mentioning it do not describe this snapshot.
- Arabic font: **Noto Sans Arabic**, arabic subset, display swap, CSS variable `--font-arabic`. HTML `lang=ar`, `dir=rtl`; body uses Arabic font and letter spacing is neutralized. Global `.eyebrow` uses uppercase/600; finder overrides its small sizes and colours.
- Glass panel: 4px corners; white border; padding `clamp(24px,4vw,48px)`; four radial gradients plus `#ffffffb8`; inset highlights and a restrained warm shadow; `backdrop-filter:blur(20px) saturate(125%)`. A second inset white line uses `::before` inset `11px 9px`, radius 3px.
- Glass CSS variables: audience tint + selected-note tints. `--scent-a` is first colour with hex alpha `55`; B/C same alpha, D uses `66`; defaults and ordering are exactly in `ScentJourney.tsx`. Note tint is derived from note English name, not the database colour field.
- Note tint categories: oud/wood/bakhoor/smoke `#a98d71`; rose/floral/flower `#c399a4`; citrus/lemon/orange/bergamot `#c7b87b`; aquatic/marine/sea `#80a6ac`; amber/saffron/vanilla `#c5a06f`; musk/powder `#b2a2bd`; otherwise the stable unsigned base-31 hash chooses from six muted colours. This is deterministic, never random.
- Step entrance: `.65s cubic-bezier(.22,1,.36,1)` from opacity 0/translateY(14px) to opacity 1/translateY(0). Results article entrance uses 1s and the same ease. Reduced motion disables these animations, audience transitions and hover transforms.
- Forward action: dark `#34322e`, white text, full pill radius, padding `16px 24px`, 11px label, 20px internal gap. Disabled opacity .35; hover `#645c50`. The small typography is intentional in this archived old design and must not be silently replaced by the new storefront's minimum type rules.

## Third-party background: exact source and lifecycle

Provenance is recorded at the top of the archived component: adapted from Aceternity UI's **background-cubes-grid-demo registry, isometric variant**, original reference `https://ui.aceternity.com/registry/background-cubes-grid-demo.json`. The archive preserves the actual adapted local code; fetching a potentially changed registry is unnecessary. This is not the distinct Originales liquid/water or sculpture component.

Direct dependencies: Three.js and Motion's `useAnimationFrame` / `useReducedMotion`. The component is dynamically imported client-side with SSR disabled. Finder overrides: cell size 110, top `#e8e4dd`, left `#d7d1c6`, right `#c8c0b4`, glow `#b7a18b`, glow .35, amplitude .45. Other defaults: gap .025, speed 7, damping .08, idle ripples true, idle delay 1.5 seconds.

The scene uses an orthographic camera on `(10,10,10)` looking at origin for true isometric projection; an instanced tall-box geometry; custom vertex/fragment shaders; per-instance height/glow fields; a nine-point Laplacian wave simulation at **120Hz** fixed step, at most eight accumulated simulation steps per render frame. Display interpolates previous/current simulation states. Pixel ratio is capped at 1.5. Window pointer movement raycasts onto the ground plane so HTML layered over the canvas still produces ripples. Brush sampling follows the pointer path, bounded push strength, Gaussian spread. Movement stops auto mode; idle ripples begin only once the field has flattened and remained quiet for the configured delay. A settling ramp damps height/velocity back to aligned cubes.

The scene pauses updates when document is hidden or the canvas container is outside the viewport. It sleeps after energy settles and wakes on movement/resize. ResizeObserver updates camera/renderer and rebuilds geometry only if a larger grid is needed. On unmount, disconnect ResizeObserver, remove exact pointer callback and dispose geometry/material/renderer. No WebGL on reduced motion. If construction fails, retain static background. Keep the Motion animation callback's delta capped at .1 second. Do not introduce global canvas IDs, long-lived singleton renderers or duplicated event listeners.

## Real data and integration boundaries

Original server page loads `getNotes()` and `getProducts()` concurrently and passes their serializable results to `ScentJourney`. `store.ts` is included as a data-mapping reference, not a requirement to query this shop from another website. Its note reader removes `is_active=false` rows. Product mapper keeps enabled note assignments. Products must include genuine audience collections/tags, not gender guessed from a name. Frontend receives only public product data.

Minimum note contract: `{id,slug,name,nameAr?,glyph?,description?,descriptionAr?,color}`. `glyph` should be a local public URL or HTTPS image. The original `NoteGlyph` falls back to `/notes/essence.svg` for missing/legacy/broken art, preserves original alpha/colour and uses optimized `next/image`. Copy `public/notes` for local fallback and generated glyph assets. Remote Storage glyph URLs require media export or deliberate reuse of public source URLs, plus the target site's `next/image` allowlist. This package does not claim to contain the remote Supabase media database.

Minimum recommendation product contract: `{id,slug,title,titleAr?,images,price,compareAtPrice?,categorySlugs,tags,notes,variants,isActive?,outOfStock?,sortRank?,rating,reviewCount,lineupSlug?}` plus optional fields consumed by original ProductCard. Notes include `kind:top|heart|base` and identifiers/names/art. Variants use actual IDs, titles, prices and original nullable stock semantics. The main site's redesign may later remove quantity inventory; **the archive deliberately preserves the old finder behaviour**, including its availability tie-break, for exact reproduction. Adapt only the other site's availability adapter if it has no numeric stock.

ProductCard's store-specific seams are `useCart`, `useWishlist`, localized routing, `storefrontProductPath`, haptics and fly-to-bag. Implement those against the destination website while keeping presentation. Wishlist originally sends guests to login; multiple-option products open their PDP instead of silently picking an option; single-option add uses its actual variant ID. If Originales classification is not used by the destination, map `storefrontProductPath` to the destination's canonical product URL and remove the special event only at that adapter seam.

Ranking is deterministic:

1. Remove `isActive === false` products.
2. Normalize selected note slugs to lowercase and deduplicate.
3. Audience uses explicit `categorySlugs` + `tags`: men = for-him/men/mens/male; women = for-her/women/womens/female; unisex = explicit unisex tag or both men's and women's labels. A unisex product is compatible with either audience; unknown classification is not presumed unisex.
4. Calculate genuine note-slug overlaps and audience compatibility. Tier 3 = overlap + audience; tier 2 = overlap outside audience; tier 1 = audience only; tier 0 = exploration.
5. Sort by tier DESC, overlap count DESC, availability DESC, `sortRank` ASC (default 0), slug alphabetically; take six.

Never reorder tiers just because an out-of-stock item exists; availability is only a tie-break after tier and hits. Never invent overlap percentages, fragrance notes, aggregate reviews, audience metadata or match language.

## Dependency versions and portability

Captured `package.json` and `package-lock.json` are the source of truth for the original installation. Relevant declared versions at capture: Next 16.3.8, React/React DOM 19.2.8, next-intl ^4.14.9, Three ^0.186.1, Motion ^14.4.0, lucide-react ^1.52.0, Tailwind ^4, clsx ^2.1.1, tailwind-merge ^3.7.0. Next uses promised route params and a client-only dynamic WebGL import. No Lenis or ScrollSmoother is used by this archived page. Use native page scroll.

The full import closure includes backend adapters to avoid missing references; it is not an instruction to install every package merely to show the quiz. `external-imports.json` inventories all package imports encountered. The standalone matching tests need TypeScript and Node built-ins. Preserve Tailwind utility support (`size-*`, `rtl:*`, `sr-only`, arbitrary font classes, responsive rules), otherwise the exact CSS alone is insufficient for shared ProductCard and note-artwork positioning.

## Verification and acceptance

From this folder run `node verify-archive.mjs`. To run the preserved ranking regressions using dependencies from the original checkout, run Node tests with current directory `source/`: `node --test tests/scent-matching.test.cjs`. In an unpacked standalone destination, install TypeScript or the captured dependency manifest first. The copied package manifest is not a ready-to-run standalone app: this is a targeted source handoff, with archive-specific restoration instructions here.

Acceptance checklist:

- Compare all three steps at desktop and <=767px, English and Arabic. Verify exact intro space, panel width, borders/blur, orbits, note-grid sizes, product cards and result spotlight.
- Start disabled; select audience; continue; select 1–3 notes; fourth unselected tile disables; selected tiles/chips still remove; query searches full library; clearing query restores top twelve.
- Back preserves audience/selections/query; Begin again clears everything; refreshed page returns to audience.
- Exact/partial/other-audience/zero-overlap results follow archived tests; duplicates do not inflate hits; unknown audience is not unisex; inactive products do not appear.
- Keyboard focus follows new H2; reduced motion is instant/static; Arabic arrow direction and note labels work.
- Move pointer over content and see cube ripples behind it. Leave viewport/hide tab: pause. Enter results: dispose cube scene and show spotlight. Back to notes: recreate one scene. No duplicate listeners or leaked canvases after repeated transitions.
- Product add/buy/wishlist use real destination services and variants. Failed images fall back. Never present draft catalog claims or fake reviews.

## Complete prompt for another website

> Implement the **exact archived original Find Your Scent page** from the attached `scent-finder` source package inside this website. Treat `source/src/components/sections/ScentJourney.tsx`, `scent-finder.exact.css`, original global CSS/font setup, `BackgroundCubesGrid.tsx` and `scent-matching.ts` as canonical design and logic files. Do not reinterpret it into a different quiz, substitute third-party visuals, approximate its appearance, adopt the Misk redesign's fonts/colours, or add questions. Keep its three steps You → The notes → Your scents; audience selection; top-12 usage-ranked note library with full-library bilingual search; removable selection of 1–3 notes; exact deterministic six-result tier ranking and honest overlap labels; original glass, taupe palette, Inter/Noto Sans Arabic fonts, orbit cards, fade/rise timings, responsive grids and spotlight results. Use the provided adapted Aceternity isometric Three.js cube implementation with the exact finder overrides, shaders, ripple simulation, pointer path and lifecycle safeguards; no other cube component or static mock. Keep native scroll and reduced-motion behaviour. Port the public catalog/note data adapters, cart/wishlist and canonical links to this website's real services while preserving all UI behavior. Public art must come from the included assets or our real media library; export/rehost remote glyph media deliberately if needed. No credentials or customer data should be imported. Read HANDOFF.md in full, inspect all relevant direct design source and shared ProductCard dependencies, use the captured tests as the recommendation specification, and verify every acceptance item in both languages and mobile/desktop. First map the destination's Product/Note contracts to the archived ones, then implement the original component and styles; adapt only integration boundaries and leave the exact design intact. Do not claim visual parity without rendering the resulting screens.
