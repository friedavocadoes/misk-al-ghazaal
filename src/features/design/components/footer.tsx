"use client";
import { config } from "@/features/design/lib/config";
import { PaymentMarks } from "./payment-marks";
import { Link } from "@/i18n/navigation";
import { useState } from "react";
import { FooterNewsletter } from "./footer-newsletter";
import { useCatalog } from "./runtime";
import { PrivacySettingsButton } from "@/components/analytics/PrivacyNotice";
import { useLocale } from "./providers";
import { Logo } from "./ui/logo";
import { waLink } from "./whatsapp";

export function Footer() {
  const { t, href } = useLocale();
  const { settings } = useCatalog();
  const year = new Date().getFullYear();

  return (
    <footer className="footer grain" data-theme="dark">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo
              variant="horizontal"
              tone="champagne"
              className="header-logo wide"
            />
            <p
              className="h3"
              style={{ marginTop: 32, color: "var(--color-bg)" }}
            >
              {t.footer.newsletterTitle}
            </p>
            <p style={{ margin: "6px 0 0", color: "var(--color-secondary)" }}>
              {t.footer.newsletterLine}
            </p>
            <FooterNewsletter />
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.shop}</h2>
            <ul>
              {(["perfumes", "oud", "bakhoor"] as const).map((k) => (
                <li key={k}>
                  <Link href={href(`/shop/${k}`)}>{t.nav[k]}</Link>
                </li>
              ))}
              {settings.features.gifts && (
                <li>
                  <Link href={href("/gifts")}>{t.nav.gifts}</Link>
                </li>
              )}
              <li>
                <Link href={href("/new")}>{t.more.footer.newIn}</Link>
              </li>
              <li>
                <Link href={href("/offers")}>{t.more.footer.offers}</Link>
              </li>
              {settings.features.discoverySet && (
                <li>
                  <Link href={href("/discovery-set")}>
                    {t.more.footer.discovery}
                  </Link>
                </li>
              )}
              {settings.features.giftCards && (
                <li>
                  <Link href="/gift-cards">{t.more.footer.giftcards}</Link>
                </li>
              )}
              {settings.features.giftWrap && (
                <li>
                  <Link href={href("/gift-wrap")}>Gift wrapping</Link>
                </li>
              )}
              {settings.features.corporateGifting && (
                <li>
                  <Link href={href("/corporate-gifting")}>
                    {t.more.footer.corporate}
                  </Link>
                </li>
              )}
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.help}</h2>
            <ul>
              <li>
                <Link href={href("/track")}>{t.more.footer.track}</Link>
              </li>
              <li>
                <Link href={href("/returns")}>{t.more.footer.returns}</Link>
              </li>
              <li>
                <Link href={href("/account")}>{t.more.acct.account}</Link>
              </li>
              <li>
                <Link href={href("/faq")}>{t.footer.faq}</Link>
              </li>
              <li>
                <Link href={href("/shipping-returns")}>
                  {t.footer.shippingReturns}
                </Link>
              </li>
              <li>
                <Link href={href("/contact")}>{t.footer.contact}</Link>
              </li>
              <li>
                <a href={waLink()} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </li>
              <li>
                <a href={`tel:${config.phones[0].tel}`} dir="ltr">
                  {config.phones[0].display}
                </a>
              </li>
              <li>
                <a href={`mailto:${config.supportEmail}`}>
                  {config.supportEmail}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t.footer.house}</h2>
            <ul>
              <li>
                <Link href="/private-label">Private Label</Link>
              </li>
              <li>
                <Link href={href("/our-house")}>{t.nav.house}</Link>
              </li>
              <li>
                <Link href={href("/stores")}>{t.nav.stores}</Link>
              </li>
              <li>
                <Link href={href("/journal")}>{t.nav.journal}</Link>
              </li>
              {settings.features.glossary && (
                <li>
                  <Link href={href("/glossary")}>{t.more.footer.glossary}</Link>
                </li>
              )}
              <li>
                <Link href={href("/scent-finder")}>{t.finder.nav}</Link>
              </li>
              {settings.features.compare && (
                <li>
                  <Link href={href("/compare")}>{t.more.footer.compare}</Link>
                </li>
              )}
              {settings.features.authenticity && (
                <li>
                  <Link href={href("/authenticity")}>
                    {t.more.footer.authenticity}
                  </Link>
                </li>
              )}
              {settings.features.press && (
                <li>
                  <Link href={href("/press")}>{t.more.footer.press}</Link>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {year} {t.brand}. {t.footer.rights}
          </span>
          <span style={{ display: "flex", gap: 16 }}>
            <Link href={href("/legal/terms")}>{t.footer.terms}</Link>
            <Link href={href("/legal/privacy")}>{t.footer.privacy}</Link>
            <Link href={href("/legal/cookies")}>{t.footer.cookies}</Link>
            <Link href={href("/account/notifications")}>
              {t.more.footer.prefs}
            </Link>
            <PrivacySettingsButton />
          </span>
          <PaymentMarks label="Payment methods" />
        </div>
      </div>
      <Logo variant="mark" tone="champagne" className="footer-mark" alt="" />
    </footer>
  );
}
