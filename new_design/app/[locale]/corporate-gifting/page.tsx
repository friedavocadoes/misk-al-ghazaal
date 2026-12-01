import { resolveLocale, alternates } from '@/lib/page';
import { CorporateForm } from '@/components/more-pages';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.corporate.title, alternates: alternates('/corporate-gifting', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <>
      <section className="section-sm champagne">
        <div className="container-text center">
          <p className="eyebrow">{t.nav.gifts}</p>
          <h1 className="h1">{t.more.corporate.title}</h1>
          <p className="lead">{t.more.corporate.lead}</p>
        </div>
      </section>
      <section className="section-sm container">
        <div className="service-grid">
          {t.more.corporate.services.map((s) => (
            <div key={s.t} className="service-card"><h2 className="h3">{s.t}</h2><p className="muted">{s.d}</p></div>
          ))}
        </div>
        <ol className="how-strip">
          {t.more.corporate.process.map((p, i) => <li key={p}><span className="step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{p}</li>)}
        </ol>
        <CorporateForm />
      </section>
    </>
  );
}
