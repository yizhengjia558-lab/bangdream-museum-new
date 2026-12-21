import "server-only";

import eventsCatalog from "@/data/events-catalog.json";
import cardLocaleNames from "@/data/card-locale-names.json";
import { getAllSiteCards, getCharacterSummaries } from "@/lib/data-server";
import type { CardData, CharacterSummary } from "@/lib/data-types";

export type EventSchedule = { startAt: string; endAt: string };

export type EventCatalogEntry = {
  id: number;
  name: { zh: string; ja: string; en: string };
  eventType: string;
  assetBundleName?: string | null;
  bannerAssetBundleName?: string | null;
  banner?: string | null;
  bannerRemote?: string | null;
  schedules: {
    jp?: EventSchedule;
    cn?: EventSchedule;
  };
  attributes: Array<{ attribute: string; percent: number }>;
  characters: Array<{ characterId: number; percent: number }>;
  rewardCards: number[];
  storyCount: number;
  musicCount: number;
};

export type EventNewCardItem = {
  card: CardData;
  source: "gacha" | "reward";
};

export type ResolvedEvent = EventCatalogEntry & {
  members: Array<{ member: CharacterSummary; percent: number }>;
  rewardCardItems: CardData[];
  /** All new cards released with this event (gacha pickup 5★/4★ + reward 3★/2★). */
  newCardItems: EventNewCardItem[];
};

function catalog(): EventCatalogEntry[] {
  return ((eventsCatalog as { events?: EventCatalogEntry[] }).events || []) as EventCatalogEntry[];
}

export function getEventIds(): string[] {
  return catalog().map((e) => String(e.id));
}

function withResolvedBanner(event: EventCatalogEntry): EventCatalogEntry {
  return {
    ...event,
    banner: resolveEventBanner(event) || event.banner || null,
  };
}

export function getAllEvents(): EventCatalogEntry[] {
  return catalog().map(withResolvedBanner);
}

export function getEventById(id: string | number): EventCatalogEntry | undefined {
  const n = Number(id);
  const event = catalog().find((e) => e.id === n);
  return event ? withResolvedBanner(event) : undefined;
}

export function resolveEvent(id: string | number): ResolvedEvent | undefined {
  const event = getEventById(id);
  if (!event) return undefined;

  const members = getCharacterSummaries();
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const cards = getAllSiteCards();
  const byId = new Map<string, CardData>();
  for (const card of cards) {
    byId.set(String(card.id), card);
    if (card.bestdori_card_id != null) byId.set(String(card.bestdori_card_id), card);
  }

  const rewardIdSet = new Set(event.rewardCards.map((cid) => String(cid)));
  const rewardCardItems = event.rewardCards
    .map((cid) => byId.get(String(cid)))
    .filter(Boolean) as CardData[];

  // Match all new gacha pickup cards released alongside this event:
  // within ±48 hours of JP startAt (or CN startAt) and matching bonus characters (or adjacent Bestdori card IDs).
  const bonusCharIds = new Set(event.characters.map((c) => c.characterId));
  const localeMap = cardLocaleNames as Record<
    string,
    { releasedAt?: { jp?: string | null; cn?: string | null } }
  >;
  const refStartIso = event.schedules.jp?.startAt || event.schedules.cn?.startAt;
  const refStartMs = refStartIso ? Date.parse(refStartIso) : NaN;
  const useCnDate = !event.schedules.jp?.startAt && Boolean(event.schedules.cn?.startAt);
  const WINDOW_MS = 48 * 3600 * 1000;

  const newCardMap = new Map<string, EventNewCardItem>();
  for (const rc of rewardCardItems) {
    newCardMap.set(rc.id, { card: rc, source: "reward" });
  }

  if (Number.isFinite(refStartMs)) {
    for (const card of cards) {
      if (newCardMap.has(card.id)) continue;
      if (card.card_kind === "birthday" || card.bestdori_type === "birthday") continue;
      if (bonusCharIds.size > 0 && (!card.character_id || !bonusCharIds.has(card.character_id))) {
        continue;
      }
      const bestdoriKey = card.bestdori_card_id != null ? String(card.bestdori_card_id) : "";
      const locMeta = bestdoriKey ? localeMap[bestdoriKey] : undefined;
      const relIso = useCnDate
        ? locMeta?.releasedAt?.cn || card.release_date
        : locMeta?.releasedAt?.jp || card.release_date;
      if (!relIso) continue;
      const relMs = Date.parse(relIso);
      if (!Number.isFinite(relMs)) continue;
      if (Math.abs(relMs - refStartMs) <= WINDOW_MS) {
        const isReward =
          rewardIdSet.has(String(card.id)) ||
          (card.bestdori_card_id != null && rewardIdSet.has(String(card.bestdori_card_id)));
        newCardMap.set(card.id, { card, source: isReward ? "reward" : "gacha" });
      }
    }
  }

  const newCardItems = [...newCardMap.values()].sort((a, b) => {
    if (a.source !== b.source) return a.source === "gacha" ? -1 : 1;
    const starDiff = (b.card.stars ?? 0) - (a.card.stars ?? 0);
    if (starDiff !== 0) return starDiff;
    return (b.card.bestdori_card_id ?? 0) - (a.card.bestdori_card_id ?? 0);
  });

  return {
    ...event,
    members: event.characters
      .map((c) => {
        const member = memberMap.get(c.characterId);
        if (!member) return null;
        return { member, percent: c.percent };
      })
      .filter(Boolean) as Array<{ member: CharacterSummary; percent: number }>,
    rewardCardItems,
    newCardItems,
  };
}

export function getEventsForServer(server: "jp" | "cn", mode: "active" | "all" = "all"): EventCatalogEntry[] {
  const now = Date.now();
  return catalog()
    .filter((event) => {
      const sk = event.schedules[server];
      if (!sk) return false;
      if (mode !== "active") return true;
      const start = Date.parse(sk.startAt);
      const end = Date.parse(sk.endAt);
      return now >= start && now <= end;
    })
    .sort((a, b) => {
      const aEnd = a.schedules[server]?.endAt || "";
      const bEnd = b.schedules[server]?.endAt || "";
      return bEnd.localeCompare(aEnd);
    })
    .map(withResolvedBanner);
}

export function resolveEventBanner(event: Pick<EventCatalogEntry, "banner" | "bannerRemote" | "id">): string {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";
  if (event.banner) {
    if (event.banner.startsWith("http://") || event.banner.startsWith("https://")) {
      return event.banner;
    }
    if (basePath && event.banner.startsWith(`${basePath}/`)) {
      return event.banner;
    }
    return `${basePath}${event.banner}`;
  }
  if (event.bannerRemote) return `https://bestdori.com/assets/${event.bannerRemote.replace(/^\/+/, "")}`;
  return "";
}
