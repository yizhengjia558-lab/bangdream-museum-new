import "server-only";

import { getAllEvents } from "@/lib/events";
import type { ChronicleEventItem } from "@/components/bands/BandChronicleTimeline";

function charIdToBandSlug(id: number): string | null {
  if (id >= 1 && id <= 5) return "poppin-party";
  if (id >= 6 && id <= 10) return "afterglow";
  if (id >= 11 && id <= 15) return "hello-happy-world";
  if (id >= 16 && id <= 20) return "pastel-palettes";
  if (id >= 21 && id <= 25) return "roselia";
  if (id >= 26 && id <= 30) return "morfonica";
  if (id >= 31 && id <= 35) return "raise-a-suilen";
  if (id >= 36 && id <= 45) return "mygo";
  return null;
}

export function getChronicleEvents(filterBandSlug?: string): ChronicleEventItem[] {
  const all = getAllEvents();
  const out: ChronicleEventItem[] = [];

  for (const ev of all) {
    const bandCount = new Map<string, number>();
    for (const ch of ev.characters || []) {
      const slug = charIdToBandSlug(ch.characterId);
      if (slug) bandCount.set(slug, (bandCount.get(slug) || 0) + 1);
    }
    const sortedBands = [...bandCount.entries()].sort((a, b) => b[1] - a[1]);
    const bandSlugs = sortedBands.map(([s]) => s);
    if (filterBandSlug && !bandSlugs.includes(filterBandSlug)) continue;

    const primaryBandSlug = sortedBands[0]?.[0] ?? null;
    const isBoxEvent = Boolean(sortedBands[0] && sortedBands[0][1] >= 4);

    out.push({
      id: ev.id,
      name: ev.name,
      eventType: ev.eventType,
      banner: ev.banner || ev.bannerRemote || null,
      cnStart: ev.schedules.cn?.startAt ?? null,
      jpStart: ev.schedules.jp?.startAt ?? null,
      attribute: ev.attributes?.[0]?.attribute ?? null,
      bandSlugs,
      primaryBandSlug,
      isBoxEvent,
    });
  }

  return out;
}
