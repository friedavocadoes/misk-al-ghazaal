# Misk Al Gazaal: website front end

Next.js 15 (React 19, TypeScript), GSAP + Lenis motion, Zustand cart. English at `/`, Arabic at `/ar`.

## Run it

You need Node.js 20 or newer (`node -v` to check; get it from nodejs.org).

```bash
cd misk-al-gazaal-web
npm install
npm run dev
```

Open http://localhost:3000 (English) and http://localhost:3000/ar (Arabic).

For a production build: `npm run build && npm start`. It deploys as-is to Vercel.

## What's where

| Path | What it is |
|---|---|
| `data/products.json` | All 48 products: prices, categories, images (from the current site). Edit here. |
| `data/content.ts` | Journal articles, FAQ, store list (DRAFT copy). |
| `messages/en.ts`, `messages/ar.ts` | Every piece of interface copy, in both languages. |
| `lib/config.ts` | Free-delivery threshold, WhatsApp number, signature product, ritual bundle. |
| `lib/commerce/index.ts` | The data adapter. Replace these functions to connect a real backend. |
| `app/globals.css` | Design tokens (colors, type scale, spacing) and all styles. |
| `components/motion/` | GSAP pieces ported from the 7hink library. |
| `next.config.mjs` | 301 redirects from the old site's URLs. |
| `middleware.ts` | English at the root, Arabic under `/ar`. |

## Before launch (TODO)

1. `lib/config.ts`: real WhatsApp number, free-delivery threshold, gift-wrap price and delivery fee (`lib/cart.ts`, `components/checkout.tsx`).
2. `data/products.json`: confirm categories and prices; add `notes` (top/heart/base) to show the scent pyramid; add `description` to replace the DRAFT line; add `rating`/`reviewCount` only from real reviews.
3. `data/content.ts`: store locations, real journal articles, FAQ answers.
4. Legal pages (`app/[locale]/legal/[doc]`), Shipping & returns, Our House story.
5. Arabic product names (currently English on both sites) and a native review of `messages/ar.ts`.
6. Search the code for `INTEGRATION POINT` to connect payments (card, Apple Pay, Google Pay, Tabby, Tamara, COD), orders, newsletter, back-in-stock, contact form and reviews.
