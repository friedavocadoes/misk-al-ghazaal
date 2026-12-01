import { resolveLocale, alternates } from '@/lib/page';
import { ContactForm } from '@/components/contact-form';
import { config } from '@/lib/config';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ topic?: string }> };

export async function generateMetadata({ params }: Props) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.pages.contactTitle, alternates: alternates('/contact', locale) };
}

export default async function Contact({ params, searchParams }: Props) {
  const { t, locale } = await resolveLocale(params);
  const c = t.pages.contactInfo;
  const { topic } = await searchParams;
  return (
    <div className="container-text section-sm">
      <h1 className="h1">{t.pages.contactTitle}</h1>
      <p className="lead muted" style={{ margin: '16px 0 40px' }}>{t.pages.contactLead}</p>
      {/* How to reach us: WhatsApp first (fastest), then phone, email, the shop */}
      <dl className="contact-info">
        <div>
          <dt>{c.whatsapp}</dt>
          <dd><a className="link" href={`https://wa.me/${config.whatsappNumber}`} target="_blank" rel="noopener noreferrer" dir="ltr">{config.whatsappDisplay}</a></dd>
        </div>
        <div>
          <dt>{c.phone}</dt>
          <dd>{config.phones.map((ph) => <a key={ph.tel} className="link" href={`tel:${ph.tel}`} dir="ltr">{ph.display}</a>)}</dd>
        </div>
        <div>
          <dt>{c.email}</dt>
          <dd><a className="link" href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a></dd>
        </div>
        <div>
          <dt>{c.shop}</dt>
          <dd><address>{config.address[locale]}</address><a className="link" href={config.mapUrl} target="_blank" rel="noopener noreferrer">{c.directions} <span className="dir-arrow" aria-hidden="true">→</span></a></dd>
        </div>
      </dl>
      <h2 className="h3" style={{ margin: '48px 0 16px' }}>{c.formTitle}</h2>
      <ContactForm initialTopic={topic} />
      <p className="small muted" style={{ marginTop: 32 }}>{config.company}</p>
    </div>
  );
}
