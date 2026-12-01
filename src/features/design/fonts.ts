import localFont from "next/font/local";
import {
  Alexandria,
  Instrument_Sans,
  Noto_Naskh_Arabic,
} from "next/font/google";

export const brandSans = localFont({
  // Latin subset, upright only (slnt pinned to 0), WOFF2: 45 KB instead of the 424 KB TTF
  src: "../../../public/fonts/AfacadFlux-Latin.woff2",
  variable: "--font-sans",
  weight: "100 1000",
  style: "normal",
  declarations: [{ prop: "font-variation-settings", value: "'slnt' 0" }],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "sans-serif"],
});

/**
 * Secondary typeface: Instrument Sans (Google Fonts, variable weight 400–700, width 75–100).
 * Used for the emotional lines: intros, statements, product descriptions.
 * Exposed as --font-serif so existing styles keep working (the name is historical).
 */
export const brandSerif = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  preload: false,
  axes: ["wdth"],
  fallback: ["system-ui", "-apple-system", "sans-serif"],
});

/** Arabic pair (brand fonts have no Arabic glyphs). */
export const arabicSans = Alexandria({
  subsets: ["arabic"],
  variable: "--font-arabic-sans",
  display: "swap",
  preload: false,
});
export const arabicSerif = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  variable: "--font-arabic-serif",
  display: "swap",
  preload: false,
});
