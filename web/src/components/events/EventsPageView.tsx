"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES } from "@/lib/themes";
import { getBandName } from "@/lib/i18n/display";
import type { EventCatalogEntry } from "@/lib/events";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

function bandSlugFromCharId(charId: number): string | null {
  if (charId >= 1 && charId <= 5) return "poppin-party";
  if (charId >= 6 && charId <= 10) return "afterglow";
  if (charId >= 11 && charId <= 15) return "hello-happy-world";
  if (charId >= 16 && charId <= 20) return "pastel-palettes";
  if (charId >= 21 && charId <= 25) return "roselia";
  if (charId >= 26 && charId <= 30) return "morfonica";
  if (charId >= 31 && charId <= 35) return "raise-a-suilen";
  if (charId >= 36 && charId <= 40) return "mygo";
  return null;
}

const EVENT_TYPE_LABELS: Record<string, { zh: string; ja: string; en: string }> = {
  story: { zh: "普通活动", ja: "通常イベント", en: "Normal" },
  versus: { zh: "对邦 (VS Live)", ja: "対バンライブ", en: "VS Live" },
  live_try: { zh: "试炼 (Live Try)", ja: "ライブトライ", en: "Live Try" },
  challenge: { zh: "挑战 (Challenge)", ja: "チャレンジ", en: "Challenge" },
  mission_live: { zh: "任务 (Mission)", ja: "ミッション", en: "Mission" },
  festival: { zh: "团队祭 (Team)", ja: "チームライブフェス", en: "Team Live" },
  medley: { zh: "组曲 (Medley)", ja: "メドレー", en: "Medley" },
};

function localizeName(name: { zh: string; ja: string; en: string }, locale: Locale) {
  if (locale === "zh") return name.zh;
  if (locale === "ja") return name.ja;
  return name.en;
}

function formatRange(startAt: string, endAt: string, locale: Locale) {
  try {
    const fmt = new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : locale === "en" ? "en-US" : "zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    return `${fmt.format(new Date(startAt))} – ${fmt.format(new Date(endAt))}`;
  } catch {
    return `${startAt.slice(0, 10)} – ${endAt.slice(0, 10)}`;
  }
}

function statusOf(startAt: string, endAt: string, now: number) {
  const start = Date.parse(startAt);
  const end = Date.parse(endAt);
  if (now < start) return "upcoming" as const;
  if (now > end) return "ended" as const;
  return "active" as const;
}

export function EventsPageView({ events }: { events: EventCatalogEntry[] }) {
  const { t, locale } = useLocale();
  const router = useRouter();
  const search = useSearchParams();
  const [server, setServer] = useState<"cn" | "jp">(search.get("server") === "jp" ? "jp" : "cn");
  const [query, setQuery] = useState(search.get("q") || "");
  const [bandFilter, setBandFilter] = useState(search.get("band") || "all");
  const [typeFilter, setTypeFilter] = useState(search.get("type") || "all");
  const [yearFilter, setYearFilter] = useState(search.get("year") || "all");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setNow(Date.now()));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (server !== "cn") params.set("server", server);
    if (query.trim()) params.set("q", query.trim());
    if (bandFilter !== "all") params.set("band", bandFilter);
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (yearFilter !== "all") params.set("year", yearFilter);
    const qs = params.toString();
    router.replace(qs ? `/events/?${qs}` : "/events/", { scroll: false });
  }, [server, query, bandFilter, typeFilter, yearFilter, router]);

  const serverEvents = useMemo(() => {
    return events
      .filter((event) => Boolean(event.schedules[server]))
      .map((event) => {
        const sk = event.schedules[server]!;
        const bandSlugs = Array.from(
          new Set(
            event.characters
              .map((c) => bandSlugFromCharId(c.characterId))
              .filter((s): s is string => Boolean(s))
          )
        );
        const year = sk.startAt.slice(0, 4);
        return {
          event,
          sk,
          bandSlugs,
          year,
          status: now === null ? ("ended" as const) : statusOf(sk.startAt, sk.endAt, now),
        };
      });
  }, [events, server, now]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const item of serverEvents) {
      if (/^\d{4}$/.test(item.year)) set.add(item.year);
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [serverEvents]);

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const item of serverEvents) {
      if (item.event.eventType) set.add(item.event.eventType);
    }
    return [...set];
  }, [serverEvents]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return serverEvents
      .filter((item) => {
        if (bandFilter !== "all" && !item.bandSlugs.includes(bandFilter)) return false;
        if (typeFilter !== "all" && item.event.eventType !== typeFilter) return false;
        if (yearFilter !== "all" && item.year !== yearFilter) return false;
        if (q) {
          const hay = `${item.event.id} ${item.event.name.zh} ${item.event.name.ja} ${item.event.name.en}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = { active: 0, upcoming: 1, ended: 2 } as const;
        if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
        return b.sk.endAt.localeCompare(a.sk.endAt);
      });
  }, [serverEvents, bandFilter, typeFilter, yearFilter, query]);

  const hasFilters = Boolean(query.trim()) || bandFilter !== "all" || typeFilter !== "all" || yearFilter !== "all";

  return (
    <div className="museum-page events-page">
      <section className="page-section relative pt-28 pb-10 sm:pt-32 sm:pb-14">
        <div className="relative page-container">
          <div className="events-page__hero">
            <SectionHeading title={t("events.title")} subtitle={t("events.subtitle")} />
            <div className="home-pulse__tabs home-pulse__tabs--lg" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={server === "cn"}
                className={cn("home-pulse__tab", server === "cn" && "home-pulse__tab--active")}
                onClick={() => setServer("cn")}
              >
                {t("pulse.serverCn")}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={server === "jp"}
                className={cn("home-pulse__tab", server === "jp" && "home-pulse__tab--active")}
                onClick={() => setServer("jp")}
              >
                {t("pulse.serverJp")}
              </button>
            </div>
            <p className="events-page__hint">{t("pulse.serverLagHint")}</p>
          </div>

          <div className="events-filter-bar" role="region" aria-label={locale === "en" ? "Filter events" : "筛选活动"}>
            <div className="events-filter-bar__row">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === "en"
                    ? "Search event title or #ID..."
                    : locale === "ja"
                      ? "イベント名・番号で検索..."
                      : "搜索活动名称或期数 ID..."
                }
                className="events-filter-bar__input"
              />

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="events-filter-bar__select"
                aria-label={locale === "en" ? "Event type" : "活动类型"}
              >
                <option value="all">{locale === "en" ? "All Types" : locale === "ja" ? "全形式" : "全部活动形式"}</option>
                {availableTypes.map((et) => (
                  <option key={et} value={et}>
                    {EVENT_TYPE_LABELS[et]?.[locale] || et}
                  </option>
                ))}
              </select>

              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="events-filter-bar__select"
                aria-label={locale === "en" ? "Year" : "年份"}
              >
                <option value="all">{locale === "en" ? "All Years" : locale === "ja" ? "全期間" : "全部年份"}</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>

              <span className="events-filter-bar__count">
                {locale === "en"
                  ? `${list.length} / ${serverEvents.length} events`
                  : locale === "ja"
                    ? `${list.length} / ${serverEvents.length} 件`
                    : `共 ${list.length} / ${serverEvents.length} 期`}
              </span>

              {hasFilters && (
                <button
                  type="button"
                  className="events-filter-bar__reset"
                  onClick={() => {
                    setQuery("");
                    setBandFilter("all");
                    setTypeFilter("all");
                    setYearFilter("all");
                  }}
                >
                  {locale === "en" ? "Reset" : locale === "ja" ? "リセット" : "重置筛选"}
                </button>
              )}
            </div>

            <div className="events-filter-bar__bands" role="group" aria-label={locale === "en" ? "Band filter" : "乐队筛选"}>
              <button
                type="button"
                className={cn("events-band-pill", bandFilter === "all" && "is-active")}
                onClick={() => setBandFilter("all")}
              >
                {locale === "en" ? "All Bands" : locale === "ja" ? "全バンド" : "全部乐队"}
              </button>
              {BAND_THEMES.map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  className={cn("events-band-pill", bandFilter === b.slug && "is-active")}
                  style={{ "--pill-accent": b.colors.primary } as React.CSSProperties}
                  onClick={() => setBandFilter(bandFilter === b.slug ? "all" : b.slug)}
                >
                  <span className="events-band-pill__dot" />
                  <span>{getBandName(b, locale)}</span>
                </button>
              ))}
            </div>
          </div>

          {list.length === 0 ? (
            <p className="home-pulse__empty">{t("events.empty")}</p>
          ) : (
            <ul className="events-page__grid">
              {list.map(({ event, sk, status }) => (
                <li key={`${server}-${event.id}`}>
                  <Link href={`/events/${event.id}/?server=${server}`} className="events-page__card events-page__card--ticket">
                    <span className="events-page__banner">
                      {event.banner ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={event.banner} alt="" loading="lazy" />
                      ) : (
                        <span className="home-pulse__event-fallback" />
                      )}
                      <span className={cn("events-page__status", `events-page__status--${status}`)}>
                        {status === "active"
                          ? t("events.status.active")
                          : status === "upcoming"
                            ? t("events.status.upcoming")
                            : t("events.status.ended")}
                      </span>
                    </span>
                    <span className="events-page__ticket-tear" aria-hidden />
                    <span className="events-page__meta">
                      <span className="events-page__ticket-stub">
                        <span className="events-page__ticket-tag">
                          ★ {EVENT_TYPE_LABELS[event.eventType]?.[locale] || "LIVE PASS"}
                        </span>
                        <span className="events-page__ticket-no">#{String(event.id).padStart(3, "0")}</span>
                      </span>
                      <span className="events-page__name">{localizeName(event.name, locale)}</span>
                      <span className="events-page__range">{formatRange(sk.startAt, sk.endAt, locale)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
