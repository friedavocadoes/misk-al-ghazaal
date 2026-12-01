/** Contact defaults from the supplied brand concept. Public overrides live in Storefront rules. */
export const config = {
  whatsappNumber: "971527427627",
  supportEmail: "info@miskalghazaalperfumes.com",
  phones: [{ display: "+971 50 496 1345", tel: "+971504961345" }],
};

/** Reference ritual product identities; names, images, options and prices always resolve from Supabase. */
export const DEFAULT_RITUAL_SLUGS = [
  "al-aqeedha-from-misk-al-ghazal-best-bakhoor",
  "dukhoon-misk-al-ghazaal",
  "amber-oud-100ml-unisex",
] as const;
