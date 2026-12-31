"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AssetImage } from "@/components/ui/AssetImage";
import { CardCornerBadges } from "@/components/cards/CardCornerBadges";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { BirthdayCelebrationWall } from "@/components/home/BirthdayCelebrationWall";
import { EventTierTracker } from "@/components/events/EventTierTracker";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardName } from "@/lib/i18n/display";
import type { CardDisplayItem } from "@/lib/cards";
import type { HomePulseData } from "@/lib/home-pulse";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

function localizeName(name: { zh: string; ja: string; en: string }, locale: Locale) {
  if (locale === "zh") return name.zh;
  if (locale === "ja") return name.ja;
  return name.en;
}

function formatCountdown(endAt: string, locale: Locale, nowMs: number | null) {
  if (nowMs === null) return "\u00A0";
  const ms = Date.parse(endAt) - nowMs;
  if (!Number.isFinite(ms) || ms <= 0) {
    return locale === "ja" ? "終了" : locale === "en" ? "Ended" : "已结束";
  }
  const days = Math.floor(ms / 864e5);
  const hours = Math.floor((ms % 864e5) / 36e5);
  if (locale === "ja") return `残り ${days}日 ${hours}時間`;
  if (locale === "en") return `${days}d ${hours}h left`;
  return `剩余 ${days} 天 ${hours} 小时`;
}

function cardArt(card: HomePulseData["recentByServer"]["cn"][number]["card"]) {
  return card.trained_file || card.trained_image || card.untrained_file || card.untrained_image;
}

export function HomePulseSection({ pulse }: { pulse: HomePulseData }) {
  const { t, locale } = useLocale();
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [lightbox, setLightbox] = useState<CardDisplayItem | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const raf = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
    };
  }, []);

  const events = pulse.eventsByServer[server] || [];

  const displays = useMemo(() => {
    const recentCards = pulse.recentByServer[server] || [];
    return recentCards
      .map(({ card, date }) => {
        const src = cardArt(card);
        if (!src) return null;
        return {
          key: `pulse-${server}-${card.id}`,
          card,
          variant: (card.trained_file || card.trained_image ? "trained" : "untrained") as "trained" | "untrained",
          src,
          date,
        } satisfies CardDisplayItem & { date: string };
      })
      .filter(Boolean) as Array<CardDisplayItem & { date: string }>;
  }, [pulse.recentByServer, server]);

  if (!events.length && !pulse.birthdays.length && !displays.length) {
    return null;
  }

  return (
    <section className="home-pulse home-pulse--console page-section relative pt-2 pb-6 lg:pt-4 lg:pb-8">
      <div className="relative page-container">
        <div className="home-quick-hub">
          <Link href={`/events/?server=${server}`} prefetch={false} className="home-quick-hub__card home-quick-hub__card--events">
            <span className="home-quick-hub__icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="16" rx="3" />
                <path d="M16 3v4M8 3v4M3 10h18" />
              </svg>
            </span>
            <span className="home-quick-hub__copy">
              <strong>{t("nav.events")}</strong>
              <span>{locale === "en" ? "CN & JP live schedule and reward cards" : locale === "ja" ? "イベント日程・報酬カード一覧" : "查看国服 / 日服全部活动日程与奖励卡"}</span>
            </span>
            <span className="home-quick-hub__go" aria-hidden>→</span>
          </Link>

          <Link href="/ranking/?tab=stamps" prefetch={false} className="home-quick-hub__card home-quick-hub__card--stamps">
            <span className="home-quick-hub__icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
                <circle cx="9.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
                <circle cx="14.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
                <path d="M9.5 14.5c.8.8 1.6 1.2 2.5 1.2s1.7-.4 2.5-1.2" />
              </svg>
            </span>
            <span className="home-quick-hub__copy">
              <strong>{locale === "en" ? "Multi-Live Stamps" : locale === "ja" ? "スタンプ図鑑" : "协力表情包"}</strong>
              <span>{locale === "en" ? "840+ chibi chat stickers · one-click PNG save" : locale === "ja" ? "全840種以上のスタンプ閲覧・ワンクリック保存" : "840+ 游戏协力 Q 版贴纸 · 按角色筛选一键存图"}</span>
            </span>
            <span className="home-quick-hub__go" aria-hidden>→</span>
          </Link>

          <Link href="/comics/" prefetch={false} className="home-quick-hub__card home-quick-hub__card--comics">
            <span className="home-quick-hub__icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="8" height="8" rx="2" />
                <rect x="13" y="3" width="8" height="8" rx="2" />
                <rect x="3" y="13" width="8" height="8" rx="2" />
                <rect x="13" y="13" width="8" height="8" rx="2" />
              </svg>
            </span>
            <span className="home-quick-hub__copy">
              <strong>{locale === "en" ? "4-Koma & Loading Art" : locale === "ja" ? "4コマ・1コマ漫画" : "官方四格漫画"}</strong>
              <span>{locale === "en" ? "620+ official 4-koma & loading illustrations" : locale === "ja" ? "公式4コマ＆ローディング1コマ画廊" : "620+ 官方四格与一格加载图 · 支持中/日版翻页阅读"}</span>
            </span>
            <span className="home-quick-hub__go" aria-hidden>→</span>
          </Link>

          <Link href="/relations/" prefetch={false} className="home-quick-hub__card home-quick-hub__card--relations">
            <span className="home-quick-hub__icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="6" cy="6" r="2.5" />
                <circle cx="18" cy="6" r="2.5" />
                <circle cx="12" cy="18" r="2.5" />
                <path d="M8.2 7.2 10.8 15.8M15.8 7.2 13.2 15.8M8.5 6h7" />
              </svg>
            </span>
            <span className="home-quick-hub__copy">
              <strong>{locale === "en" ? "Relationship Map" : locale === "ja" ? "キャラクター相関図" : "人物关系图"}</strong>
              <span>{locale === "en" ? "Interactive cross-band bonds, schools & CRYCHIC" : locale === "ja" ? "バンドを超えた関係・学校・姉妹の相関図" : "跨乐队羁绊、同校/姐妹/打工与 CRYCHIC 关系网"}</span>
            </span>
            <span className="home-quick-hub__go" aria-hidden>→</span>
          </Link>

          <Link href="/pilgrimage/" prefetch={false} className="home-quick-hub__card home-quick-hub__card--pilgrimage">
            <span className="home-quick-hub__icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
                <circle cx="12" cy="11" r="2.2" />
              </svg>
            </span>
            <span className="home-quick-hub__copy">
              <strong>{locale === "en" ? "Pilgrimage Map" : locale === "ja" ? "聖地巡礼マップ" : "圣地巡礼地图"}</strong>
              <span>{locale === "en" ? "Waseda, Shimokitazawa & Ikebukuro real-life spots" : locale === "ja" ? "早稲田・下北沢・池袋の舞台探訪ガイド" : "下北沢・早稻田・池袋经典地标与一键地图导航"}</span>
            </span>
            <span className="home-quick-hub__go" aria-hidden>→</span>
          </Link>
        </div>

        <div className="home-pulse__server-bar">
          <div className="home-pulse__server-copy">
            <h2 className="home-pulse__title">{t("pulse.serverSwitchTitle")}</h2>
            <p className="home-pulse__hint">{t("pulse.serverLagHint")}</p>
          </div>
          <div className="home-pulse__tabs home-pulse__tabs--lg" role="tablist" aria-label={t("pulse.serverSwitchTitle")}>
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
        </div>

        <div className="home-pulse__events">
          <div className="home-pulse__head home-pulse__head--split">
            <div>
              <h2 className="home-pulse__title">{t("pulse.eventsTitle")}</h2>
            </div>
            <Link href={`/events/?server=${server}`} className="home-pulse__more">
              {t("pulse.eventsMore")}
            </Link>
          </div>

          {events.length === 0 ? (
            <p className="home-pulse__empty">{t("pulse.eventsEmpty")}</p>
          ) : (
            <div className="home-pulse__event-grid">
              {events.map((event) => (
                <Link
                  key={`${event.server}-${event.id}`}
                  className="home-pulse__event"
                  href={`/events/${event.id}/?server=${server}`}
                >
                  <span className="home-pulse__event-banner">
                    {event.banner ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={event.banner} alt="" loading="lazy" />
                    ) : (
                      <span className="home-pulse__event-fallback" aria-hidden />
                    )}
                    <span className="home-pulse__server-tag">{server.toUpperCase()}</span>
                  </span>
                  <span className="home-pulse__event-meta">
                    <span className="home-pulse__event-name">{localizeName(event.name, locale)}</span>
                    <span className="home-pulse__event-count">{formatCountdown(event.endAt, locale, nowMs)}</span>
                  </span>
                </Link>
              ))}
              {events[0] ? (
                <EventTierTracker
                  eventId={events[0].id}
                  eventType={events[0].eventType ?? ""}
                  server={server}
                  startAt={events[0].startAt}
                  endAt={events[0].endAt}
                  compact
                  detailHref={`/events/${events[0].id}/?server=${server}`}
                />
              ) : null}
            </div>
          )}
        </div>

        <BirthdayCelebrationWall />

        <div className="home-pulse__servers">
            <div className="home-pulse__head">
              <h2 className="home-pulse__title">{t("pulse.serverTitle")}</h2>
            </div>

            {displays.length === 0 ? (
              <p className="home-pulse__empty">{t("pulse.serverEmpty")}</p>
            ) : (
              <ul className="home-pulse__card-grid">
                {displays.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      className="home-pulse__card"
                      onClick={() => setLightbox(item)}
                    >
                      <span className="home-pulse__card-art">
                        <AssetImage
                          src={item.src}
                          alt=""
                          variant="mobile"
                          className="home-pulse__card-img"
                        />
                      </span>
                      <span className="home-pulse__card-meta">
                        <CardCornerBadges card={item.card} variant={item.variant} compact />
                        <span className="home-pulse__card-name">{getCardName(item.card, locale)}</span>
                        <span className="home-pulse__card-date">{item.date}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </div>
      </div>

      <CardDetailModal
        item={lightbox}
        items={displays}
        onSelectItem={setLightbox}
        onClose={() => setLightbox(null)}
        themeColor="#e9435e"
      />
    </section>
  );
}
