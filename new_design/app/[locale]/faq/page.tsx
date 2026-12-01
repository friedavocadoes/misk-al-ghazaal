import { faq } from '@/data/content';
import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.footer.faq, alternates: alternates('/faq', locale) };
}

/** 7hink: accordion-css-animation. */
export default async function Faq({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  const items = faq[locale];
  return (
    <div className="container-text section-sm">
      <h1 className="h1" style={{ marginBottom: 40 }}>{t.pages.faqTitle}</h1>
      <div className="accordion">
        {items.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <div className="acc-body">{f.a}</div>
          </details>
        ))}
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org', '@type': 'FAQPage',
            mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }),
        }}
      />
    </div>
  );
}
