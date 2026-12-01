'use client';
import { DIAL_CODES } from '@/lib/phone';

/** Country-code picker that sits before a phone input inside .phone-wrap. */
export function DialCode({ value, onChange, label, disabled }: { value: string; onChange: (v: string) => void; label: string; disabled?: boolean }) {
  return (
    <select className="input phone-code" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} autoComplete="tel-country-code">
      {DIAL_CODES.map((d) => (
        <option key={d.iso} value={d.code}>{d.flag} {d.code}</option>
      ))}
    </select>
  );
}
