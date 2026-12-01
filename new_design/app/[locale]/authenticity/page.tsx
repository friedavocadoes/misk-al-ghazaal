import { resolveLocale, alternates } from '@/lib/page';
import { IconSeal, IconCheck } from '@/components/ui/icons';
import { config } from '@/lib/config';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  void locale;
  return { title: t.more.authenticity.title, alternates: alternates('/authenticity', locale) };
}

export default async function Page({ params }: Props) {
  const { t, locale, href } = await resolveLocale(params);
  void t; void locale; void href;
  return (
    <div className="container section-sm">
      <header className="help-head">
        <h1 className="h1">{t.more.authenticity.title}</h1>
        <p className="lead muted">{t.more.authenticity.lead}</p>
      </header>
      <div className="auth-grid">
        <section className="summary-box">
          <h2 className="h3">{t.more.authenticity.whereTitle}</h2>
          <ul className="tick-list">{t.more.authenticity.where.map((w) => <li key={w}><IconSeal />{w}</li>)}</ul>
        </section>
        <section className="summary-box">
          <h2 className="h3">{t.more.authenticity.signsTitle}</h2>
          <ul className="tick-list">{t.more.authenticity.signs.map((w) => <li key={w}><IconCheck />{w}</li>)}</ul>
        </section>
      </div>
      <section className="section-sm center">
        <h2 className="h2">{t.more.authenticity.verifyTitle}</h2>
        <p className="lead muted">{t.more.authenticity.verify}</p>
        <a className="btn btn-primary" href={`https://wa.me/${config.whatsappNumber}`} target="_blank" rel="noopener noreferrer">{t.more.authenticity.verifyCta}</a>
      </section>
    </div>
  );
}
