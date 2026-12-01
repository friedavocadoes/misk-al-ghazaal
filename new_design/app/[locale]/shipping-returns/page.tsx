import { resolveLocale, alternates, type LocaleParams } from '@/lib/page';
import { config } from '@/lib/config';

export async function generateMetadata({ params }: LocaleParams) {
  const { t, locale } = await resolveLocale(params);
  return { title: t.footer.shippingReturns, alternates: alternates('/shipping-returns', locale) };
}

export default async function ShippingReturns({ params }: LocaleParams) {
  const { t } = await resolveLocale(params);
  return (
    <div className="container-text section-sm">
      <h1 className="h1">{t.footer.shippingReturns} <span className="draft-flag">{t.common.draft}</span></h1>
      <div className="prose">
        <h2>{t.checkout.delivery}</h2>
        <p>{t.product.delivery}. {t.announcement.replace('{amount}', String(config.freeShippingThreshold))}.</p>
        <h2>{t.footer.shippingReturns}</h2>
        <p>{t.product.returns}.</p>
      </div>
    </div>
  );
}
