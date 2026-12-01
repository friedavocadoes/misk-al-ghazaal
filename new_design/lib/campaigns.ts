import { campaigns, type Campaign } from '@/data/campaigns';
import { config } from './config';

const DUBAI = '+04:00';

/** The campaign running now (Dubai time), or the one being previewed in development. */
export function getActiveCampaign(now: Date = new Date()): Campaign | null {
  if (config.showDrafts && config.previewCampaign) {
    return campaigns.find((c) => c.id === config.previewCampaign) ?? null;
  }
  return (
    campaigns.find((c) => {
      if (!c.approved) return false;
      const start = new Date(`${c.start}T00:00:00${DUBAI}`);
      const end = new Date(`${c.end}T23:59:59${DUBAI}`);
      return now >= start && now <= end;
    }) ?? null
  );
}
