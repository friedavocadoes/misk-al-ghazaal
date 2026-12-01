"use client";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "./runtime";

/**
 * Payment method logos in the footer. Drop the official files from each provider's brand kit into
 * public/payments/ with these names (SVG preferred): visa.svg, mastercard.svg, amex.svg, apple-pay.svg,
 * google-pay.svg, tabby.svg, tamara.svg. Until a file exists, its text badge shows instead.
 */
const MARKS = [
  { key: "visa", label: "Visa" },
  { key: "mastercard", label: "Mastercard" },
  { key: "amex", label: "American Express" },
  { key: "apple-pay", label: "Apple Pay" },
  { key: "google-pay", label: "Google Pay" },
  { key: "tabby", label: "tabby" },
  { key: "tamara", label: "tamara" },
] as const;

function Mark({
  k,
  label,
  text,
  noLogo,
}: {
  k: string;
  label: string;
  text?: string;
  noLogo?: boolean;
}) {
  const [failed, setFailed] = useState(!!noLogo);
  const img = useRef<HTMLImageElement>(null);
  // A missing file can fail before hydration, when onError isn't listening yet: check once mounted.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, []);
  return (
    <span className={`pay-mark${failed ? "" : " has-logo"}`} title={label}>
      {failed ? (
        (text ?? label)
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          src={`/payments/${k}.svg`}
          alt={label}
          height={24}
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}

export function PaymentMarks({ label }: { label: string }) {
  const { paymentMethods } = useCatalog();
  const enabled = (key: string) =>
    ["visa", "mastercard", "amex"].includes(key)
      ? paymentMethods.includes("card")
      : key === "apple-pay"
        ? paymentMethods.includes("apple_pay")
        : paymentMethods.includes(key);
  return (
    <span className="pay-icons" aria-label={label}>
      <Mark k="cod" label="Cash on delivery" noLogo />
      {MARKS.filter((m) => enabled(m.key)).map((m) => (
        <Mark key={m.key} k={m.key} label={m.label} />
      ))}
    </span>
  );
}
