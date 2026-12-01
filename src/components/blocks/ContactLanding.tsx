import { ContactMotion } from "./ContactMotion";
import { Suspense } from "react";
import { ContactChannels } from "./ContactChannels";
import { ContactExperience, type ContactTopic } from "./ContactExperience";
import { SITE } from "@/lib/site";
import { pick } from "@/lib/i18n";
import type { Locale } from "@/i18n/routing";
export function ContactLanding({
  locale,
  title,
  eyebrow,
  products,
  initialTopic,
}: {
  locale: Locale;
  title: string;
  eyebrow: string;
  products:
    | { slug: string; title: string; titleAr?: string }[]
    | Promise<{ slug: string; title: string; titleAr?: string }[]>;
  initialTopic: ContactTopic | null;
}) {
  const ar = locale === "ar";
  return (
    <div className="contact-page">
      <header className="contact-intro">
        <p className="eyebrow">{ar ? "تواصل معنا" : "Contact us"}</p>
        <h1>{title}</h1>
      </header>
      <ContactMotion>
        <ContactChannels locale={locale} />
        <section id="correspondence" className="contact-correspondence">
          <div
            className="contact-section-heading studio-form-heading"
            data-contact-reveal
          >
            <p className="eyebrow">{ar ? "على مهل" : "At your own pace"}</p>
            <h2>{ar ? "لنجعله حديثاً شخصياً" : "Make it personal."}</h2>
          </div>
          <Suspense
            fallback={
              <div
                className="contact-experience min-h-96 animate-pulse p-8"
                aria-busy="true"
              >
                <p className="text-sm text-fog">
                  {ar ? "جارٍ تجهيز رسالتك…" : "Preparing your conversation…"}
                </p>
              </div>
            }
          >
            <ContactInquiry products={products} initialTopic={initialTopic} />
          </Suspense>
        </section>
        <p className="contact-address-line">{pick(SITE.address, locale)}</p>
      </ContactMotion>
    </div>
  );
}

async function ContactInquiry({
  products,
  initialTopic,
}: {
  products:
    | { slug: string; title: string; titleAr?: string }[]
    | Promise<{ slug: string; title: string; titleAr?: string }[]>;
  initialTopic: ContactTopic | null;
}) {
  return (
    <ContactExperience products={await products} initialTopic={initialTopic} />
  );
}
