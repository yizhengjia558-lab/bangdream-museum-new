"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AssetImage } from "@/components/ui/AssetImage";
import { CardCornerBadges } from "@/components/cards/CardCornerBadges";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { StoryReaderPanel } from "@/components/story/StoryReaderPanel";
import { EventTierTracker } from "@/components/events/EventTierTracker";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardName, getCharacterName } from "@/lib/i18n/display";
import type { CardDisplayItem } from "@/lib/cards";
import type { ResolvedEvent } from "@/lib/events";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

const EVENT_MODE_META: Record<
  string,
  { zh: string; ja: string; en: string; descZh: string; color: string }
> = {
  story: {
    zh: "协力演出（通常活动）",
    ja: "通常イベント",
    en: "Normal / Story Event",
    descZh: "自由 / 协力打歌累计活动 Pt",
    color: "#ff5a8a",
  },
  versus: {
    zh: "竞演LIVE（对邦）",
    ja: "対バンライブ",
    en: "VS Live",
    descZh: "5 人同台比拼分数，按名次结算额外 Pt",
    color: "#ff4b6e",
  },
  vs_live: {
    zh: "竞演LIVE（对邦）",
    ja: "対バンライブ",
    en: "VS Live",
    descZh: "5 人同台比拼分数，按名次结算额外 Pt",
    color: "#ff4b6e",
  },
  live_try: {
    zh: "LIVE试炼（试炼活动）",
    ja: "ライブトライ！",
    en: "Live Try!",
    descZh: "完成分数/连击/判定等试炼目标赢取加成与称号",
    color: "#a855f7",
  },
  challenge: {
    zh: "挑战LIVE（CP活动）",
    ja: "チャレンジライブ",
    en: "Challenge Live",
    descZh: "平时攒 CP，消耗 CP 挑战指定活动曲目冲高分",
    color: "#f59e0b",
  },
  mission_live: {
    zh: "任务LIVE（协力任务）",
    ja: "ミッションライブ",
    en: "Mission Live",
    descZh: "达成阶段任务领取丰厚奖励，支持协力刷分",
    color: "#10b981",
  },
  festival: {
    zh: "团队LIVE节（5v5 队邦）",
    ja: "チームライブフェス",
    en: "Team Live Festival",
    descZh: "选择阵营 5v5 匹配对抗，争夺阵营胜利加成",
    color: "#3b82f6",
  },
  medley: {
    zh: "组曲LIVE（Medley）",
    ja: "メドレーライブ",
    en: "Medley Live",
    descZh: "自选 3 首曲目连续演奏，编组 3 支队伍挑战总分",
    color: "#ec4899",
  },
};

const ATTR_META: Record<
  string,
  { zh: string; ja: string; en: string; color: string; bg: string; key: "powerful" | "cool" | "pure" | "happy" }
> = {
  powerful: { zh: "Powerful", ja: "Powerful", en: "Powerful", color: "#ff345a", bg: "rgba(255,52,90,0.16)", key: "powerful" },
  power: { zh: "Powerful", ja: "Powerful", en: "Powerful", color: "#ff345a", bg: "rgba(255,52,90,0.16)", key: "powerful" },
  cool: { zh: "Cool", ja: "Cool", en: "Cool", color: "#4f86ff", bg: "rgba(79,134,255,0.18)", key: "cool" },
  pure: { zh: "Pure", ja: "Pure", en: "Pure", color: "#34d399", bg: "rgba(52,211,153,0.16)", key: "pure" },
  happy: { zh: "Happy", ja: "Happy", en: "Happy", color: "#fb923c", bg: "rgba(251,146,60,0.18)", key: "happy" },
};

function GbpAttrIcon({ attrKey, color }: { attrKey: "powerful" | "cool" | "pure" | "happy"; color: string }) {
  return (
    <span
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm"
      style={{ backgroundColor: color, color: "#ffffff" }}
      aria-hidden
    >
      {attrKey === "powerful" ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
          <path d="M12.6 2.5c.3 2.7-1.1 4.4-2.4 5.9-1.4 1.6-2.7 3.1-2.7 5.6 0 2.9 2.2 5.5 5 5.5 3.1 0 5.5-2.5 5.5-5.8 0-3.1-2-5.7-3.4-7.4-.2 1.4-.9 2.3-1.8 2.8.6-2.2.8-4.4-.2-6.6Z" />
        </svg>
      ) : attrKey === "cool" ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
          <path d="M15.8 3.6a8.6 8.6 0 1 0 4.6 15.2A7.2 7.2 0 0 1 15.8 3.6Z" />
        </svg>
      ) : attrKey === "pure" ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
          <path d="M12 2.5 14.7 9.3 21.5 12 14.7 14.7 12 21.5 9.3 14.7 2.5 12 9.3 9.3 12 2.5Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
          <circle cx="9" cy="10" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="15" cy="10" r="1.2" fill="currentColor" stroke="none" />
          <path d="M8 14.5c1.1 1.8 2.6 2.5 4 2.5s2.9-.7 4-2.5" />
        </svg>
      )}
    </span>
  );
}

function localizeName(name: { zh: string; ja: string; en: string }, locale: Locale) {
  if (locale === "zh") return name.zh;
  if (locale === "ja") return name.ja;
  return name.en;
}

function formatDateTime(iso: string, locale: Locale) {
  try {
    return new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : locale === "en" ? "en-US" : "zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatCountdown(ms: number) {
  if (ms <= 0) return "";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}天 ${h}小时 ${m}分 ${s}秒`;
  if (h > 0) return `${h}小时 ${m}分 ${s}秒`;
  return `${m}分 ${s}秒`;
}

function pickInitialServer(event: ResolvedEvent, query: string | null): "cn" | "jp" {
  if (query === "jp" && event.schedules.jp) return "jp";
  if (query === "cn" && event.schedules.cn) return "cn";
  if (event.schedules.cn) {
    const now = Date.now();
    const start = Date.parse(event.schedules.cn.startAt);
    const end = Date.parse(event.schedules.cn.endAt);
    if (now >= start && now <= end) return "cn";
  }
  if (event.schedules.jp) return "jp";
  return event.schedules.cn ? "cn" : "jp";
}

type CardViewMode = "both" | "trained" | "untrained";

export function EventDetailView({ event }: { event: ResolvedEvent }) {
  const { t, locale } = useLocale();
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [server, setServer] = useState<"cn" | "jp">(() => pickInitialServer(event, search.get("server")));
  const [cardView, setCardView] = useState<CardViewMode>("both");
  const [lightbox, setLightbox] = useState<CardDisplayItem | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const queryServer = search.get("server");

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setServer(pickInitialServer(event, queryServer));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [event, queryServer]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const switchServer = (next: "cn" | "jp") => {
    if (!event.schedules[next] || next === server) return;
    setServer(next);
    const params = new URLSearchParams(search.toString());
    params.set("server", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const schedule = event.schedules[server];
  const modeInfo = EVENT_MODE_META[event.eventType?.toLowerCase() ?? ""];
  const modeLabel = modeInfo
    ? locale === "ja"
      ? modeInfo.ja
      : locale === "en"
        ? modeInfo.en
        : modeInfo.zh
    : event.eventType || t("events.type.other");

  // Schedule live status
  const scheduleStatus = useMemo(() => {
    if (!schedule) return null;
    const start = Date.parse(schedule.startAt);
    const end = Date.parse(schedule.endAt);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    if (nowMs < start) {
      return { state: "upcoming" as const, label: "即将开启", countdown: formatCountdown(start - nowMs) };
    }
    if (nowMs <= end) {
      return { state: "active" as const, label: "进行中", countdown: formatCountdown(end - nowMs) };
    }
    return { state: "ended" as const, label: "已结束", countdown: "" };
  }, [schedule, nowMs]);

  // Build flat modal list containing BOTH untrained and trained variants of all new event cards
  const allModalItems = useMemo(() => {
    const list: CardDisplayItem[] = [];
    for (const { card } of event.newCardItems) {
      const untrained = card.untrained_file || card.untrained_image;
      const trained = card.trained_file || card.trained_image;
      if (untrained) {
        list.push({
          key: `event-${card.id}-untrained`,
          card,
          variant: "untrained",
          src: untrained,
        });
      }
      if (trained) {
        list.push({
          key: `event-${card.id}-trained`,
          card,
          variant: "trained",
          src: trained,
        });
      }
    }
    return list;
  }, [event.newCardItems]);

  const gachaCount = useMemo(
    () => event.newCardItems.filter((c) => c.source === "gacha").length,
    [event.newCardItems]
  );
  const rewardCount = useMemo(
    () => event.newCardItems.filter((c) => c.source === "reward").length,
    [event.newCardItems]
  );

  return (
    <div className="museum-page event-detail">
      <section className="page-section relative pt-28 pb-8 sm:pt-32">
        <div className="relative page-container">
          <Link href={`/events/?server=${server}`} className="event-detail__back">
            ← {t("events.back")}
          </Link>

          <div className="event-detail__hero">
            <div className="event-detail__banner">
              {event.banner ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={event.banner} alt={localizeName(event.name, locale)} />
              ) : (
                <span className="home-pulse__event-fallback" aria-hidden />
              )}
              <span className="event-detail__server-chip">{server.toUpperCase()}</span>
            </div>

            <div className="event-detail__intro">
              <div className="event-detail__intro-main">
                <p className="hero-eyebrow">
                  {t("events.detailEyebrow")} · ID: {event.id}
                </p>
                <h1 className="event-detail__title">{localizeName(event.name, locale)}</h1>

                <div className="event-detail__mode-row">
                  <span
                    className="event-detail__mode-badge"
                    style={{
                      borderColor: modeInfo?.color ?? "#ff5a8a",
                      background: `${modeInfo?.color ?? "#ff5a8a"}22`,
                    }}
                  >
                    {modeLabel}
                  </span>
                  {scheduleStatus ? (
                    <span className={cn("event-detail__status-badge", `is-${scheduleStatus.state}`)}>
                      {scheduleStatus.label}
                      {scheduleStatus.countdown ? ` · 剩余 ${scheduleStatus.countdown}` : ""}
                    </span>
                  ) : null}
                </div>
                {modeInfo?.descZh && locale === "zh" ? (
                  <p className="event-detail__mode-desc">{modeInfo.descZh}</p>
                ) : null}
              </div>

              <div className="event-detail__intro-side">
                <div className="home-pulse__tabs home-pulse__tabs--lg" role="tablist" aria-label={t("pulse.serverSwitchTitle")}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={server === "cn"}
                    disabled={!event.schedules.cn}
                    className={cn("home-pulse__tab", server === "cn" && "home-pulse__tab--active")}
                    onClick={() => switchServer("cn")}
                  >
                    {t("pulse.serverCn")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={server === "jp"}
                    disabled={!event.schedules.jp}
                    className={cn("home-pulse__tab", server === "jp" && "home-pulse__tab--active")}
                    onClick={() => switchServer("jp")}
                  >
                    {t("pulse.serverJp")}
                  </button>
                </div>

                {schedule ? (
                  <dl className="event-detail__schedule">
                    <div>
                      <dt>{t("events.starts")}</dt>
                      <dd>{formatDateTime(schedule.startAt, locale)}</dd>
                    </div>
                    <div>
                      <dt>{t("events.ends")}</dt>
                      <dd>{formatDateTime(schedule.endAt, locale)}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="home-pulse__empty">{t("events.noSchedule")}</p>
                )}

                {event.schedules.jp && event.schedules.cn ? (
                  <p className="event-detail__lag">{t("pulse.serverLagHint")}</p>
                ) : !event.schedules.cn && event.schedules.jp ? (
                  <p className="event-detail__lag">{t("events.cnNotYet")}</p>
                ) : !event.schedules.jp && event.schedules.cn ? (
                  <p className="event-detail__lag">{t("events.jpOnlyMissing")}</p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bonus Members & Bonus Attributes */}
      <section className="page-section relative pb-10">
        <div className="relative page-container event-detail__panels">
          <div className="event-detail__panel">
            <h2 className="event-detail__panel-title">{t("events.bonusMembers")}</h2>
            {event.members.length === 0 ? (
              <p className="home-pulse__empty">{t("events.noMembers")}</p>
            ) : (
              <ul className="event-detail__members">
                {event.members.map(({ member, percent }) => (
                  <li key={member.id}>
                    <Link href={`/characters/${member.slug}/`} prefetch={false} className="event-detail__member">
                      <span className="event-detail__member-art">
                        <AssetImage
                          src={member.portrait || member.standing}
                          alt=""
                          variant="thumb"
                          className="event-detail__member-img"
                        />
                      </span>
                      <span className="event-detail__member-copy">
                        <span className="event-detail__member-name">{getCharacterName(member, locale)}</span>
                        <span className="event-detail__member-bonus">+{percent}%</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="event-detail__panel">
            <h2 className="event-detail__panel-title">{t("events.bonusAttrs")}</h2>
            {event.attributes.length === 0 ? (
              <p className="home-pulse__empty">{t("events.noAttrs")}</p>
            ) : (
              <ul className="event-detail__attrs">
                {event.attributes.map((attr) => {
                  const meta = ATTR_META[attr.attribute.toLowerCase()];
                  const label = meta
                    ? locale === "ja"
                      ? meta.ja
                      : locale === "en"
                        ? meta.en
                        : meta.zh
                    : attr.attribute;
                  return (
                    <li
                      key={`${attr.attribute}-${attr.percent}`}
                      className="event-detail__attr event-detail__attr--styled"
                      style={{
                        borderColor: meta?.color ?? "rgba(255,255,255,0.16)",
                        background: meta?.bg ?? "rgba(255,255,255,0.04)",
                      }}
                    >
                      <span className="event-detail__attr-name">
                        {meta ? <GbpAttrIcon attrKey={meta.key} color={meta.color} /> : null}
                        <span>{label}</span>
                      </span>
                      <strong style={{ color: meta?.color }}>+{attr.percent}%</strong>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="event-detail__meta-pills">
              <span>打歌模式：{modeLabel}</span>
              <span>
                {t("events.storyMusic")
                  .replace("{stories}", String(event.storyCount))
                  .replace("{musics}", String(event.musicCount))}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Tsugu / Bestdori Tier Cutoff Prediction Tracker */}
      {schedule ? (
        <section className="page-section relative pb-10">
          <div className="relative page-container">
            <EventTierTracker
              eventId={event.id}
              eventType={event.eventType}
              server={server}
              startAt={schedule.startAt}
              endAt={schedule.endAt}
            />
          </div>
        </section>
      ) : null}

      {/* All New Event Cards (Gacha Pickup + Event Rewards, Untrained & Trained!) */}
      <section className="page-section relative pb-16 sm:pb-20">
        <div className="relative page-container">
          <div className="event-cards__head">
            <div>
              <h2 className="event-detail__panel-title">
                本期全部新卡面（共 {event.newCardItems.length} 张）
              </h2>
              <p className="event-cards__sub">
                包含卡池新卡 {gachaCount} 张 + 活动奖励卡 {rewardCount} 张 · 点击任意特训前 / 特训后卡面可查看大图
              </p>
            </div>

            <div className="event-cards__toggle" role="tablist" aria-label="卡面展示模式">
              <button
                type="button"
                role="tab"
                aria-selected={cardView === "both"}
                className={cn("event-cards__tab", cardView === "both" && "is-active")}
                onClick={() => setCardView("both")}
              >
                特训前 + 特训后
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={cardView === "trained"}
                className={cn("event-cards__tab", cardView === "trained" && "is-active")}
                onClick={() => setCardView("trained")}
              >
                仅特训后
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={cardView === "untrained"}
                className={cn("event-cards__tab", cardView === "untrained" && "is-active")}
                onClick={() => setCardView("untrained")}
              >
                仅特训前
              </button>
            </div>
          </div>

          {event.newCardItems.length === 0 ? (
            <p className="home-pulse__empty">{t("events.noRewards")}</p>
          ) : (
            <ul className={cn("event-new-cards", cardView !== "both" && "event-new-cards--single")}>
              {event.newCardItems.map(({ card, source }) => {
                const untrained = card.untrained_file || card.untrained_image;
                const trained = card.trained_file || card.trained_image;
                const showUntrained =
                  Boolean(untrained) && (cardView === "both" || cardView === "untrained" || !trained);
                const showTrained =
                  Boolean(trained) && (cardView === "both" || cardView === "trained");

                const openVariant = (variant: "untrained" | "trained", src: string) => {
                  const found = allModalItems.find(
                    (it) => it.card.id === card.id && it.variant === variant
                  );
                  setLightbox(
                    found ?? {
                      key: `event-${card.id}-${variant}`,
                      card,
                      variant,
                      src,
                    }
                  );
                };

                return (
                  <li key={card.id} className="event-new-card">
                    <div className="event-new-card__top">
                      <span
                        className={cn(
                          "event-new-card__source",
                          source === "gacha" ? "is-gacha" : "is-reward"
                        )}
                      >
                        {source === "gacha" ? "卡池新卡" : "活动奖励"}
                      </span>
                      <span className="event-new-card__stars">{card.stars ? `${card.stars}★` : card.rarity}</span>
                      <strong className="event-new-card__title">{getCardName(card, locale)}</strong>
                      {card.character_name_cn ? (
                        <span className="event-new-card__char">{card.character_name_cn}</span>
                      ) : null}
                    </div>

                    <div
                      className={cn(
                        "event-new-card__pair",
                        !(showUntrained && showTrained) && "event-new-card__pair--one"
                      )}
                    >
                      {showUntrained && untrained ? (
                        <button
                          type="button"
                          className="event-new-card__slot"
                          onClick={() => openVariant("untrained", untrained)}
                        >
                          <span className="event-new-card__art">
                            <AssetImage
                              src={untrained}
                              alt={`${getCardName(card, locale)} 特训前`}
                              variant="mobile"
                              className="event-new-card__img"
                            />
                          </span>
                          <span className="event-new-card__badges">
                            <CardCornerBadges card={card} variant="untrained" compact />
                          </span>
                          <span className="event-new-card__tag">特训前</span>
                        </button>
                      ) : null}

                      {showTrained && trained ? (
                        <button
                          type="button"
                          className="event-new-card__slot"
                          onClick={() => openVariant("trained", trained)}
                        >
                          <span className="event-new-card__art">
                            <AssetImage
                              src={trained}
                              alt={`${getCardName(card, locale)} 特训后`}
                              variant="mobile"
                              className="event-new-card__img"
                            />
                          </span>
                          <span className="event-new-card__badges">
                            <CardCornerBadges card={card} variant="trained" compact />
                          </span>
                          <span className="event-new-card__tag event-new-card__tag--trained">特训后</span>
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="page-section relative pb-14">
        <div className="relative page-container">
          <StoryReaderPanel mode="event" eventId={event.id} />
        </div>
      </section>

      <CardDetailModal
        item={lightbox}
        items={allModalItems}
        onSelectItem={setLightbox}
        onClose={() => setLightbox(null)}
        themeColor="#e9435e"
      />
    </div>
  );
}
