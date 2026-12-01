'use client';
import { useState } from 'react';
import { useLocale } from './providers';
import { waLink } from './whatsapp';
import { DialCode } from './ui/dial-code';
import { DEFAULT_DIAL } from '@/lib/phone';

type Topic = 'order' | 'product' | 'business' | 'other';

export function ContactForm({ initialTopic }: { initialTopic?: string }) {
  const { t } = useLocale();
  // One topic, chosen by the visitor; nothing pre-selected (owner, 30 Nov). initialTopic is accepted but not used.
  void initialTopic;
  const [topic, setTopic] = useState<Topic | null>(null);
  const [dial, setDial] = useState(DEFAULT_DIAL);
  const [sent, setSent] = useState(false);
  if (sent) return <p className="lead" role="status">{t.pages.sent}</p>;
  return (
    <form
      style={{ display: 'grid', gap: 16 }}
      onSubmit={(e) => {
        e.preventDefault();
        // INTEGRATION POINT: send to email/CRM.
        setSent(true);
      }}
    >
      <a className="btn btn-primary" href={waLink()} target="_blank" rel="noopener noreferrer" style={{ justifySelf: 'start' }}>WhatsApp</a>
      <div className="field-row two">
        <div className="field"><label htmlFor="c-name">{t.checkout.name}</label><input id="c-name" className="input" required autoComplete="name" /></div>
        <div className="field"><label htmlFor="c-email">{t.checkout.email}</label><input id="c-email" type="email" className="input" required autoComplete="email" /></div>
      </div>
      <div className="field">
        <label htmlFor="c-phone">{t.checkout.phone}</label>
        <div className="phone-wrap" dir="ltr">
          <DialCode value={dial} onChange={setDial} label={t.common.countryCode} />
          <input id="c-phone" name="phone" className="input" type="tel" inputMode="tel" autoComplete="tel-national" required pattern="[0-9 ()\-]{6,18}" />
        </div>
        <input type="hidden" name="dial" value={dial} />
      </div>
      <fieldset className="field plain">
        <legend className="field-label">{t.pages.contactTopic}</legend>
        <div className="chips topic-chips" role="radiogroup" aria-label={t.pages.contactTopic}>
          {(Object.keys(t.pages.topics) as Topic[]).map((k) => (
            <button key={k} type="button" role="radio" className="chip" aria-checked={topic === k} aria-pressed={topic === k} onClick={() => setTopic(k)}>
              {t.pages.topics[k]}
            </button>
          ))}
        </div>
        {/* INTEGRATION POINT: selected topics go with the message */}
        <input type="hidden" name="topic" value={topic ?? ''} />
      </fieldset>
      {/* "Something else": ask what it is */}
      {topic === 'other' && (
        <div className="field">
          <label htmlFor="c-other">{t.pages.topicOther}</label>
          <input id="c-other" name="topicOther" className="input" required autoFocus />
        </div>
      )}
      <div className="field"><label htmlFor="c-msg">{t.pages.contactMessage}</label><textarea id="c-msg" className="input" required rows={5} /></div>
      <button className="btn btn-primary" type="submit" style={{ justifySelf: 'start' }}>{t.pages.send}</button>
    </form>
  );
}
