'use client';
import { config } from '@/lib/config';
import { PaymentMarks } from './payment-marks';
import Link from 'next/link';
import { useState } from 'react';
import { subscribe } from '@/lib/commerce';
import { useLocale } from './providers';
import { Logo } from './ui/logo';
import { waLink } from './whatsapp';

export function Footer() {
  const { t, href } = useLocale();
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const year = new Date().getFullYear();

  return (
    <footer className="footer grain" data-theme="dark">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo variant="horizontal" tone="champagne" className="header-logo wide" />
            <p className="h3" style={{ marginTop: 32, color: 'var(--color-bg)' }}>{t.footer.newsletterTitle}</p>
            <p style={{ margin: '6px 0 0', color: 'var(--color-secondary)' }}>{t.footer.newsletterLine}</p>
            {done ? (
              <p role="status" style={{ marginTop: 16, color: 'var(--color-secondary)' }}>{t.footer.subscribed}</p>
            ) : (
              <form
                className="footer-news"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!/^\S+@\S+\.\S+$/.test(email)) return;
                  await subscribe(email, 'newsletter');
                  setDone(true);
                }}
              >
                <label htmlFor="news-email" className="sr-only">{t.footer.email}</label>
                <input id="news-email" type="email" required placeholder={t.footer.email} value={email} onChange={(e) => setEmail(e.target.value)} />
                <button type="submit" className="btn btn-primary">{t.footer.subscribe}</button>
              </form>
            )}
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.shop}</h2>
            <ul>
              {(['perfumes', 'oud', 'bakhoor'] as const).map((k) => (
                <li key={k}><Link href={href(`/shop/${k}`)}>{t.nav[k]}</Link></li>
              ))}
              <li><Link href={href('/gifts')}>{t.nav.gifts}</Link></li>
              <li><Link href={href('/new')}>{t.more.footer.newIn}</Link></li>
              <li><Link href={href('/offers')}>{t.more.footer.offers}</Link></li>
              <li><Link href={href('/discovery-set')}>{t.more.footer.discovery}</Link></li>
              <li><Link href={href('/gift-cards')}>{t.more.footer.giftcards}</Link></li>
              <li><Link href={href('/corporate-gifting')}>{t.more.footer.corporate}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.help}</h2>
            <ul>
              <li><Link href={href('/track')}>{t.more.footer.track}</Link></li>
              <li><Link href={href('/returns')}>{t.more.footer.returns}</Link></li>
              <li><Link href={href('/account')}>{t.more.acct.account}</Link></li>
              <li><Link href={href('/faq')}>{t.footer.faq}</Link></li>
              <li><Link href={href('/shipping-returns')}>{t.footer.shippingReturns}</Link></li>
              <li><Link href={href('/contact')}>{t.footer.contact}</Link></li>
              <li><a href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
              <li><a href={`tel:${config.phones[0].tel}`} dir="ltr">{config.phones[0].display}</a></li>
              <li><a href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.house}</h2>
            <ul>
              <li><Link href={href('/our-house')}>{t.nav.house}</Link></li>
              <li><Link href={href('/stores')}>{t.nav.stores}</Link></li>
              <li><Link href={href('/journal')}>{t.nav.journal}</Link></li>
              <li><Link href={href('/glossary')}>{t.more.footer.glossary}</Link></li>
              <li><Link href={href('/scent-finder')}>{t.finder.nav}</Link></li>
              <li><Link href={href('/compare')}>{t.more.footer.compare}</Link></li>
              <li><Link href={href('/authenticity')}>{t.more.footer.authenticity}</Link></li>
              <li><Link href={href('/press')}>{t.more.footer.press}</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} {t.brand}. {t.footer.rights}</span>
          <span style={{ display: 'flex', gap: 16 }}>
            <Link href={href('/legal/terms')}>{t.footer.terms}</Link>
            <Link href={href('/legal/privacy')}>{t.footer.privacy}</Link>
            <Link href={href('/legal/cookies')}>{t.footer.cookies}</Link>
            <Link href={href('/email-preferences')}>{t.more.footer.prefs}</Link>
          </span>
          <PaymentMarks label="Payment methods" />
        </div>
      </div>
      <Logo variant="mark" tone="champagne" className="footer-mark" alt="" />
    </footer>
  );
}
