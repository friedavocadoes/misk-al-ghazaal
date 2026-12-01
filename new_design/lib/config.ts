/** Business settings. Values marked TODO need confirming by Misk Al Gazaal. */
export const config = {
  freeShippingThreshold: 200, // TODO: confirm free-delivery threshold (AED)
  whatsappNumber: '971527427627', // digits only, with country code (owner, 30 Nov)
  supportEmail: 'info@miskalghazaalperfumes.com',
  /** Company and shop details (owner, 30 Nov). Shown on Contact, Stores and in the footer. */
  company: 'Misk Al Ghazal Perfumes Trading LLC',
  phones: [
    { label: 'mobile', display: '+971 50 496 1345', tel: '+971504961345' },
    { label: 'shop', display: '04 370 0532', tel: '+97143700532' },
  ],
  whatsappDisplay: '+971 52 742 7627',
  address: {
    en: 'Shop No. 8, Ground Floor, Mamzar Centre, near Al Qiyadah Metro Station, Deira, Dubai, United Arab Emirates',
    ar: 'محل رقم 8، الطابق الأرضي، مركز الممزر، بالقرب من محطة مترو القيادة، ديرة، دبي، الإمارات العربية المتحدة',
  },
  // Google Maps share link to the shop (owner, 30 Nov).
  mapUrl: 'https://maps.app.goo.gl/hETkve2G4rZZkZQq8',
  signatureSlug: 'the-legend-eau-de-parfum-100ml-unisex', // product featured in the Home "Signature" section
  ritualSlugs: ['al-aqeedha-from-misk-al-ghazal-best-bakhoor', 'dukhoon-misk-al-ghazaal', 'amber-oud-100ml-unisex'], // room → clothes → skin
  installments: 4, // Tabby / Tamara split
  siteUrl: 'https://www.miskalghazaalperfumes.com',
  /** Draft copy, placeholder notes and DRAFT tags show while developing and are hidden in production builds. */
  showDrafts: process.env.NODE_ENV !== 'production',
  /** Development only: id from data/campaigns.ts to preview (e.g. 'ramadan-2027'), or '' for none. */
  previewCampaign: '',
  /** Hour (Dubai time, 24 h) before which orders ship the same day; null hides the countdown.
   *  TODO (owner): confirm the real cut-off. The 15:00 shown in development is a placeholder. */
  dispatchCutoffHour: (process.env.NODE_ENV !== 'production' ? 15 : null) as number | null,
};
