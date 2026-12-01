"use client";
import { useEffect, useState } from "react";
import { useStorefrontSettings } from "../runtime";
import { useLocale, fmt } from "../providers";
import { IconTruck } from "../ui/icons";

/** Minutes left until today's dispatch cut-off in Dubai, or null when it has passed / isn't set. */
function minutesLeft(cutoff: number | null, now = new Date()): number | null {
  if (cutoff == null) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const h = Number(parts.find((x) => x.type === "hour")?.value);
  const m = Number(parts.find((x) => x.type === "minute")?.value);
  const left = cutoff * 60 - (h * 60 + m);
  return left > 0 ? left : null;
}

/** "Order within 2 h 14 min to ship today". Updates every minute; hidden after the cut-off. */
export function DispatchCountdown() {
  const { t } = useLocale();
  const settings = useStorefrontSettings();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () =>
      setLeft(
        minutesLeft(
          settings.features.dispatchCountdown
            ? settings.dispatchCutoffHour
            : null,
        ),
      );
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [settings.dispatchCutoffHour, settings.features.dispatchCountdown]);
  if (left == null) return null;
  const h = Math.floor(left / 60);
  const m = left % 60;
  const time = h ? fmt(t.ux.hours, { h, m }) : fmt(t.ux.minutes, { m });
  return (
    <p className="dispatch-note">
      <IconTruck /> {fmt(t.ux.dispatch, { time })}
    </p>
  );
}
