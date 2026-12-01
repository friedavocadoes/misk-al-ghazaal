# Misk Al Gazaal design system

Source of truth for every visual decision. Tokens live in `app/globals.css` (`:root`) and `lib/gsap.ts` (`MOTION`).
Changing a token or rule here changes it everywhere. One-off exceptions only via **Overrides** (bottom).

## 1. Colour

| Token | Hex | Role |
|---|---|---|
| `--color-primary` (Teal) | #095E66 | Primary buttons, headings, dark surfaces |
| `--color-primary-hover` (Deep Teal) | #074D54 | Primary hover fill |
| `--color-bg` (Ivory) | #FBF7EF | Page background, text on dark. Translucent Ivory: `rgb(var(--color-bg-rgb) / α)` |
| `--color-card` (White) | #FFFFFF | Cards, panels, chips |
| `--color-secondary` (Champagne) | #F3D7A5 | Secondary text on dark, secondary hover, dark-surface secondary button |
| `--color-secondary-dark` (Gold) | #D6AF5F | Hover wipes and accents (no longer a button fill). **Never text on light** |
| `--color-accent` (Gulf Teal) | #16A0A3 | Focus ring and success (added to bag, progress), icons. On Ivory: 24px+ text, icons and graphics only |
| `--color-accent-glow` (Gulf Glow) | #1BDDD4 | Screen-only highlight, **only on Teal surfaces**. Never on Ivory |
| `--color-saffron` (Saffron) | #A23B2A | Accent: offer and New badges, campaign highlights, Ivory text on it. **Never a primary button** |
| `--color-bronze` (Deep Bronze) | #9C7A36 | Gold-coloured text on Ivory, 24px+ only |
| `--color-ink` | #0F2A2D | Main text. **Never a surface** |
| `--color-muted` | #4A6264 | Supporting text |
| `--color-error` | #B3261E | Form errors: invalid-field ring and error text only (6.5:1 on Ivory) |
| `--color-ghost-dark` | #82B0B2 | Not-yet-read words in scroll-highlight text on Teal (large text only; 3.14:1). They turn Champagne as you scroll |
| `--color-ghost` | #829290 | Not-yet-read words in scroll-highlight text (large text only; 3.04:1 on Warm Ivory). They turn Ink as you scroll |

Rules
- Light surfaces: Ivory page, White cards. Dark surface: Teal. The hero video carries the only tint.
- Text on light: Ink / Muted / Teal headings. Text on dark: Ivory / Champagne (Gold allowed).
- No transparency (except the hero video tint). No borders (focus rings excepted).
- Header takes the opposite colour of the section beneath it.
- Product photos sit on White image wells with no blend mode (the photos are shot on white). This applies everywhere: cards, tiles, gallery, zoom, bag and checkout thumbnails.
- Minimum contrast: 4.5:1 for text under 24px, 3:1 above.
- No hard-coded colour values: translucent colours use the channel tokens, e.g. `rgb(var(--color-primary-rgb) / 0.55)`. Channels exist for bg, primary, ink, secondary, card, muted, accent and tint (tint = hero video only). `--color-white` is a legacy alias of Ivory; pure white is `--color-card`.

## 2. Typography

| Role | English | Arabic |
|---|---|---|
| Primary (headings, UI, body) | Afacad Flux | Alexandria |
| Secondary (lead, statements, descriptions) | Instrument Sans | Noto Naskh Arabic |

Scale: `--fs-hero`, `--fs-h1`, `--fs-h2`, `--fs-h3`, `--fs-statement`, `--fs-lead`, `--fs-body` 17px, `--fs-small` 15px, `--fs-caption` 13px.

Rules
- **Desktop (900px and up): no text below 16px** (owner, 27 Nov). `--fs-small` and `--fs-caption` both become 16px there, and every smaller size is raised to 16px. Exceptions: the bag-count badge number and dev-only DRAFT flags.
- Phones: body 17px. Secondary text ≥ 14px. Uppercase tracked labels ≥ 12px. Badge numbers ≥ 12px.
- Text inputs ≥ 16px (prevents iOS zoom).
- Instrument Sans only from 400 (no 300). Afacad Flux can go lighter.
- Arabic: `--fs-small` 16 and `--fs-caption` 14; labels never tracked or uppercased.
- Arabic: +1–2px over the Latin size for small text; no letter-spacing or uppercase.

## 3. Spacing, radius, layout
- Spacing: `--space-half` 4, `--space-1` 8, `--space-1-5` 12, `--space-2` 16, `--space-3` 24, `--space-4` 32, `--space-5` 48, `--space-6` 64. Every `gap` uses these. Sections `--section-y`, `--section-y-sm`. Gutter `--gutter`.
- Radius: `--r-xs` 8, `--r-sm` 12, `--r-md` 18, `--r-lg` 28, `--r-pill` (and 50% for circles).
- Breakpoints: 380 (small phones only), 640, 900 (main: mobile ↔ desktop), 1200. Max-width queries use 639 / 899 / 1199.
- Icon buttons: two sizes only, `--icon-btn` 44 (standalone) and `--icon-btn-sm` 36 (on cards, with a 44 hit area).
- Touch targets ≥ 44×44px (small visuals get a 44px hit area via `::after`).
- Overlays (menu, sheets, bag, zoom) use `useDialog` from `lib/use-dialog.ts`: focus in, Tab trapped, Escape closes, focus returns.
- Headings: one H1 per page (visually hidden if needed), no skipped levels.
- Draft content (`.draft-flag`, placeholder notes) shows only in development (`config.showDrafts`).

## 4. Components

### States (every list, page and product)
| State | Pattern |
|---|---|
| Empty (shop, wishlist, bag, drawer) and error | `EmptyState`: brand mark, title, one line, actions (primary + secondary) |
| Loading | Skeleton: White blocks pulsing to Champagne (no shimmer, no transparency) |
| Sold out | Teal flag on the card, softened image and text; product page shows a White panel with a notify form |
| Low stock (1–5 left) | Champagne flag on the card; "Only N left" with a Gold dot on the product page |
| Missing image | `ImageFallback`: brand mark + "Image coming soon" on Ivory |

### Step numbers
One style everywhere (Ritual, notes, checkout, confirmation): two digits ("01"), caption size, tabular figures, Muted (Champagne on Teal).


| Component | On light | On dark (Teal) |
|---|---|---|
| Primary button `.btn-primary` | Teal / Ivory text → hover Deep Teal | Ivory / Teal text → hover Champagne |
| Secondary button `.btn-secondary` | Champagne / Teal text → Teal ripple, Ivory text (owner, 27 Nov) | Champagne / Teal text → Ivory ripple |
| Chip / filter `.chip` | White / Ink → hover & selected Teal | — |
| Text link `.link` | Teal, underline draws in | Ivory, Champagne underline |
| Icon buttons, quick-add | Teal → hover Deep Teal | Ivory → hover Champagne |
| Product card | White card, Ivory image well, no border | — |

Rules
- Gold buttons only for genuine second choices. Navigational shortcuts and filters are chips.
- Same pill shape for a role everywhere (no text-link variant of a button).
- Carousels: round prev / next buttons (`.carousel-nav`, Teal fill, Ivory icon) sit at the top right of the section, level with the heading. Each press moves one card. They dim and stop at either end. Swipe, trackpad and keyboard still scroll. In Arabic the icons flip and the order mirrors.

### Account, order and form patterns (added 2026-11-24)
| Pattern | Rule |
|---|---|
| Auth card `.auth-card` | One White card, centred, max 440px: brand mark, Teal title, one line, form, one primary action, quiet links. Guest checkout always offered on sign-in |
| Segmented control `.segmented` | Two options in an Ivory pill; the chosen one is a White pill with Teal text. Used for Email / Mobile code |
| Password field | Show/Hide text button inside the field, end side |
| Account frame `.account` | Side nav (stacks into a scrolling row on phones), selected link is a Teal pill. Signed-out visitors go to sign-in |
| Status chip `.status-chip` | Champagne default; Gulf Teal for out for delivery; Teal for delivered; Ivory/Muted for cancelled |
| Status timeline `.timeline` | Vertical rail: done = Teal dot with tick, current = Gulf Teal dot with ring, upcoming = Champagne dot (White on Champagne panels) |
| Stepper `.stepper` | Top bar per step: Teal once reached, White before. Used for multi-step flows (returns) |
| Toggle switch `.switch` | Ivory track → Teal when on, White knob, mirrors in Arabic. For on/off preferences only |
| Form fields (input, select, textarea, search) | **White** fill, no border (owner, 27 Nov, replaces the earlier Champagne rule). On a White surface (cards, auth card, White panels such as order lookup) fields turn Ivory so they stay visible. Never Champagne |
| Fieldsets `fieldset.plain` | No frame; can shrink (no min-content width) so option rows wrap on phones |
| Forms | Never nest a form inside another (invalid HTML, breaks hydration) |

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--ease` | cubic-bezier(0.25, 0.1, 0.25, 1) | UI transitions: hover, press, colour, drawers |
| `--ease-reveal` / GSAP `reveal` | linear(0, 0.079, 0.168, 0.27, 0.39, 0.527, 0.656, 0.746, 0.806, 0.847, 0.877, 0.9, 0.918, 0.933, 0.945, 0.955, 0.963, 0.97, 0.976, 0.981, 0.985, 0.988, 0.991, 0.993, 0.995, 0.997, 0.998, 0.999, 1, 1, 1) | Everything that enters: title cascades, content reveals, hero text, page transition, finder steps (GSAP default ease) |
| `--dur-press` | 0.15s | Press feedback |
| `--dur-colour` | 0.35s | Colour/background changes |
| `--dur-fill` | 0.5s | Button fill, link underline |
| `--dur-reveal` | 0.8s | CSS twin of GSAP `MOTION.reveal`: progress rails and step changes (ritual rail, dots, step text) |
| `--dur-zoom` / `--zoom-hover` | 0.8s / 1.1 | Image hover zoom on tiles and cards (`--ease`). The photo zooms inside its frame; the tile, label and arrow never move. |
| `MOTION.*` (gsap) | press .15, fast .25, base .5, reveal .8, heading .9 | Every GSAP tween; eases only `brand` / `brandOut` (or `none` for scrubs and timers) |

Page transition: a quiet fade-up (`--dur-fill`, `--ease`) on navigation, never on the first load (`app/[locale]/template.tsx`).
Add to bag: the drawer opening is the confirmation; no flying image.

Title cascade (`components/motion/cascade.tsx`, mounted once in the layout): for every main-content h1/h2 (and h3 styled .h1/.h2), the eyebrow above fades up, the title words rise from a mask (`MOTION.heading`, `wordStagger`), then up to two subtitle paragraphs fade up, all on the reveal ease. It plays at once if in view (after the loader), otherwise on scroll. It waits until React has finished hydrating (scans run when the browser is idle) and also picks up titles that appear later. Skipped: hero slides (own choreography), dialogs, cards that already reveal, hidden headings. New pages need no extra code.

Interaction tiers
1. Pill buttons: rising fill (`circle` from bottom), press scale 0.97.
2. Compact controls: colour only, no hover scale, press scale 0.94.
3. Text links: underline draws from the reading-start side.
4. Image tiles: photo zooms to `--zoom-hover` over `--dur-zoom`; no lift, no label scale, no arrow nudge.
- `prefers-reduced-motion`: no fills/scales, colour change only.

## 6. Overrides (one-offs, only when the owner says "override")

| Where | What | Reason | Date |
|---|---|---|---|
| Hero video | Dark Ink tint over video | Legibility (owner request) | 2026-11 |
