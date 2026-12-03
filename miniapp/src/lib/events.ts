import eventsJson from "../data/events.json";
import type { Locale } from "./i18n";
import { localizeName } from "./i18n";

export type EventSchedule = { startAt: string; endAt: string };

export type MuseumEvent = {
  id: number;
  name: { zh: string; ja: string; en: string };
  eventType: string;
  banner: string;
  schedules: { jp?: EventSchedule; cn?: EventSchedule };
  attributes: Array<{ attribute: string; percent: number }>;
  characters: Array<{ characterId: number; percent: number }>;
  rewardCards: number[];
  storyCount: number;
  musicCount: number;
};

export type EventStatus = "active" | "upcoming" | "ended";

export const events = ((eventsJson as { events: MuseumEvent[] }).events || []) as MuseumEvent[];

export function getEventById(id: string | number): MuseumEvent | undefined {
  const n = Number(id);
  return events.find((e) => e.id === n);
}

export function eventDisplayName(event: MuseumEvent, locale: Locale): string {
  return localizeName(event.name, locale);
}

export function statusOf(startAt: string, endAt: string, now = Date.now()): EventStatus {
  const start = Date.parse(startAt);
  const end = Date.parse(endAt);
  if (now < start) return "upcoming";
  if (now > end) return "ended";
  return "active";
}

export function listEventsForServer(server: "cn" | "jp", now = Date.now()) {
  return events
    .filter((event) => Boolean(event.schedules[server]))
    .map((event) => {
      const sk = event.schedules[server]!;
      return { event, sk, status: statusOf(sk.startAt, sk.endAt, now) };
    })
    .sort((a, b) => {
      const rank = { active: 0, upcoming: 1, ended: 2 } as const;
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.sk.endAt.localeCompare(a.sk.endAt);
    });
}

export function formatRange(startAt: string, endAt: string): string {
  const a = startAt.slice(0, 10);
  const b = endAt.slice(0, 10);
  return `${a} – ${b}`;
}

export function eventTypeLabel(type: string, locale: Locale): string {
  const map: Record<string, Record<Locale, string>> = {
    mission_live: { zh: "任务 Live", en: "Mission Live", ja: "ミッションライブ" },
    challenge: { zh: "挑战 Live", en: "Challenge Live", ja: "チャレンジライブ" },
    vs_live: { zh: "对战 Live", en: "VS Live", ja: "対バンライブ" },
    versus: { zh: "对战 Live", en: "VS Live", ja: "対バンライブ" },
    live_try: { zh: "试炼 Live", en: "Live Try", ja: "ライブトライ" },
    medley: { zh: "组曲", en: "Medley", ja: "メドレー" },
    story: { zh: "剧情活动", en: "Story Event", ja: "ストーリー" },
  };
  return map[type]?.[locale] || type;
}
