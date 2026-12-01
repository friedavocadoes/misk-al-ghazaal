/**
 * Store list for /stores and /stores/[slug].
 * TODO (owner): add real stores here (slug, names, addresses, hours, phone, map link).
 * In development, a clearly labelled sample store is shown so the page can be reviewed.
 */
import { config } from '@/lib/config';
import { demoStores, type DemoStore } from './demo-account';

export type StoreInfo = DemoStore;
export const realStores: StoreInfo[] = [
  {
    slug: 'deira-mamzar-centre',
    name: { en: 'Misk Al Gazaal, Mamzar Centre', ar: 'مسك الغزال، مركز الممزر' },
    address: config.address,
    // TODO (owner): opening hours, e.g. ['10:00 – 22:00', '16:00 – 22:00']
    phone: config.phones[1].display,
    mapUrl: config.mapUrl,
  },
];

export function allStores(): StoreInfo[] {
  return realStores.length ? realStores : config.showDrafts ? demoStores : [];
}
