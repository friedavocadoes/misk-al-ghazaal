/** Country dialling codes for phone fields. UAE first, then GCC, then the main source markets. */
export const DIAL_CODES = [
  { iso: 'AE', code: '+971', flag: '🇦🇪' },
  { iso: 'SA', code: '+966', flag: '🇸🇦' },
  { iso: 'QA', code: '+974', flag: '🇶🇦' },
  { iso: 'KW', code: '+965', flag: '🇰🇼' },
  { iso: 'BH', code: '+973', flag: '🇧🇭' },
  { iso: 'OM', code: '+968', flag: '🇴🇲' },
  { iso: 'IN', code: '+91', flag: '🇮🇳' },
  { iso: 'PK', code: '+92', flag: '🇵🇰' },
  { iso: 'BD', code: '+880', flag: '🇧🇩' },
  { iso: 'PH', code: '+63', flag: '🇵🇭' },
  { iso: 'EG', code: '+20', flag: '🇪🇬' },
  { iso: 'JO', code: '+962', flag: '🇯🇴' },
  { iso: 'LB', code: '+961', flag: '🇱🇧' },
  { iso: 'GB', code: '+44', flag: '🇬🇧' },
  { iso: 'US', code: '+1', flag: '🇺🇸' },
  { iso: 'RU', code: '+7', flag: '🇷🇺' },
  { iso: 'FR', code: '+33', flag: '🇫🇷' },
  { iso: 'DE', code: '+49', flag: '🇩🇪' },
] as const;
export const DEFAULT_DIAL = '+971';

/** Digits only, with a leading trunk 0 dropped (050… → 50…). */
export function localDigits(v: string): string {
  return v.replace(/\D/g, '').replace(/^0+/, '');
}

/** Any country: 6–14 national digits (E.164 allows 15 in total). */
export function isValidPhone(v: string): boolean {
  return /^\d{6,14}$/.test(localDigits(v));
}

/** Full international number, e.g. +971501234567. */
export function toE164(code: string, v: string): string {
  return `${code}${localDigits(v)}`;
}
