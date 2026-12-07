"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import characterLocaleData from "@/data/character-locale.json";
import { AssetImage } from "@/components/ui/AssetImage";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCharacterSummaries } from "@/lib/data";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import { getBandByFolder } from "@/lib/themes";
import type { CharacterSummary } from "@/lib/data-types";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/utils";

const WISHES_STORAGE_KEY = "bd-birthday-wishes-v1";
const CELEBRATION_WINDOW_DAYS = 7;

interface BirthdayMember {
  id: number;
  birthday: string; // "MM-DD"
  month: number;
  day: number;
  member: CharacterSummary;
  bandColor: string;
  bandLabel: string;
}

function getLocalDayStamp(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Compute days elapsed since the most recent occurrence of MM-DD (0..365)
 * and days until the next upcoming occurrence of MM-DD (0..365).
 */
function computeBirthdayOffsets(month: number, day: number, now: Date) {
  const year = now.getFullYear();
  const todayUtc = getLocalDayStamp(now);
  const thisYearBday = Date.UTC(year, month - 1, day);
  const prevYearBday = Date.UTC(year - 1, month - 1, day);
  const nextYearBday = Date.UTC(year + 1, month - 1, day);

  const msPerDay = 86_400_000;
  const daysSince =
    thisYearBday <= todayUtc
      ? Math.round((todayUtc - thisYearBday) / msPerDay)
      : Math.round((todayUtc - prevYearBday) / msPerDay);

  const daysUntil =
    thisYearBday >= todayUtc
      ? Math.round((thisYearBday - todayUtc) / msPerDay)
      : Math.round((nextYearBday - todayUtc) / msPerDay);

  return { daysSince, daysUntil };
}

function formatMonthDay(month: number, day: number, locale: Locale) {
  if (locale === "en") {
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2024, month - 1, day)));
    } catch {
      return `${month}/${day}`;
    }
  }
  return `${month}月${day}日`;
}

export function BirthdayCelebrationWall() {
  const { locale } = useLocale();
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [wishes, setWishes] = useState<Record<string, number>>({});
  const [recentPopId, setRecentPopId] = useState<number | null>(null);
  const [showFullYear, setShowFullYear] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setNowDate(new Date());
      try {
        const raw = localStorage.getItem(WISHES_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, number>;
          if (parsed && typeof parsed === "object") setWishes(parsed);
        }
      } catch {
        /* ignore */
      }
    });
    const timer = window.setInterval(() => setNowDate(new Date()), 60_000);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(timer);
    };
  }, []);

  const allBirthdays = useMemo<BirthdayMember[]>(() => {
    const members = getCharacterSummaries();
    const byId = new Map(members.map((m) => [m.id, m]));
    const rawMap = characterLocaleData as Record<
      string,
      { zh?: string; ja?: string; en?: string; birthday?: string }
    >;

    const list: BirthdayMember[] = [];
    for (const [idStr, info] of Object.entries(rawMap)) {
      if (!info?.birthday) continue;
      const id = Number(idStr);
      const member = byId.get(id);
      if (!member) continue;
      const [mm, dd] = info.birthday.split("-").map(Number);
      if (!mm || !dd) continue;
      const band = getBandByFolder(member.band_folder);
      list.push({
        id,
        birthday: info.birthday,
        month: mm,
        day: dd,
        member,
        bandColor: band?.colors.primary ?? "#ff5a7a",
        bandLabel: band ? getBandName(band, locale) : member.band,
      });
    }
    return list.sort((a, b) => a.month - b.month || a.day - b.day);
  }, [locale]);

  const { celebrating, upcoming } = useMemo(() => {
    const refDate = nowDate ?? new Date(2026, 0, 1);
    const enriched = allBirthdays.map((item) => ({
      ...item,
      ...computeBirthdayOffsets(item.month, item.day, refDate),
    }));

    const active = enriched
      .filter((item) => item.daysSince >= 0 && item.daysSince <= CELEBRATION_WINDOW_DAYS)
      .sort((a, b) => a.daysSince - b.daysSince);

    const activeIds = new Set(active.map((a) => a.id));
    const nextUp = enriched
      .filter((item) => !activeIds.has(item.id) && item.daysUntil > 0)
      .sort((a, b) => a.daysUntil - b.daysUntil)
      .slice(0, 6);

    return { celebrating: active, upcoming: nextUp };
  }, [allBirthdays, nowDate]);

  const sendWish = (charId: number) => {
    const yearKey = `${nowDate?.getFullYear() ?? 2026}-${charId}`;
    setWishes((prev) => {
      const next = { ...prev, [yearKey]: (prev[yearKey] ?? 0) + 1 };
      try {
        localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    setRecentPopId(charId);
    window.setTimeout(() => {
      setRecentPopId((cur) => (cur === charId ? null : cur));
    }, 600);
  };

  const monthGroups = useMemo(() => {
    const map = new Map<number, BirthdayMember[]>();
    for (let m = 1; m <= 12; m++) map.set(m, []);
    for (const item of allBirthdays) {
      map.get(item.month)?.push(item);
    }
    return [...map.entries()];
  }, [allBirthdays]);

  const currentYear = nowDate?.getFullYear() ?? 2026;

  return (
    <div className="bday-wall">
      <div className="bday-wall__header">
        <div>
          <h2 className="home-pulse__title">
            {locale === "en"
              ? "Birthday Celebration Wall & Countdown"
              : locale === "ja"
                ? "お誕生日お祝いウォール＆カウントダウン"
                : "角色生日庆祝墙 & 倒计时"}
          </h2>
          <p className="bday-wall__sub">
            {locale === "en"
              ? "Celebrating characters for 7 days after their birthday"
              : locale === "ja"
                ? "お誕生日から7日間お祝い展示中"
                : "寿星庆祝墙保留 7 天 · 随时为推点亮生日祝福"}
          </p>
        </div>

        <button
          type="button"
          className={cn("bday-wall__toggle", showFullYear && "is-active")}
          onClick={() => setShowFullYear((v) => !v)}
          aria-expanded={showFullYear}
        >
          <span>
            {showFullYear
              ? locale === "en"
                ? "Hide 12-Month Calendar"
                : locale === "ja"
                  ? "年間一覧を閉じる"
                  : "收起全年生日表"
              : locale === "en"
                ? "All 40 Birthdays (1–12)"
                : locale === "ja"
                  ? "全40名の誕生日一覧"
                  : "全员 1–12 月生日"}
          </span>
          <span aria-hidden>{showFullYear ? "▴" : "▾"}</span>
        </button>
      </div>

      {/* 7-Day Celebration Wall */}
      {celebrating.length > 0 ? (
        <div className="bday-wall__active-grid">
          {celebrating.map((entry) => {
            const isToday = entry.daysSince === 0;
            const daysRemaining = CELEBRATION_WINDOW_DAYS - entry.daysSince;
            const wishKey = `${currentYear}-${entry.id}`;
            const wishCount = wishes[wishKey] ?? 0;
            const popping = recentPopId === entry.id;
            const style = { ["--bday-accent" as string]: entry.bandColor } as CSSProperties;

            return (
              <article
                key={entry.id}
                className={cn("bday-card", isToday && "bday-card--today")}
                style={style}
              >
                <span className="bday-card__confetti" aria-hidden />
                <div className="bday-card__top">
                  <Link href={`/characters/${entry.member.slug}/`} className="bday-card__avatar">
                    <AssetImage
                      src={entry.member.portrait || entry.member.standing}
                      alt={getCharacterName(entry.member, locale)}
                      variant="thumb"
                      className="bday-card__avatar-img"
                    />
                  </Link>
                  <div className="bday-card__info">
                    <div className="bday-card__badges">
                      <span className="bday-card__pill bday-card__pill--live">
                        {isToday
                          ? locale === "en"
                            ? "Happy Birthday Today!"
                            : locale === "ja"
                              ? "今日がお誕生日！"
                              : "今日生日快乐！"
                          : locale === "en"
                            ? `Celebrating · ${daysRemaining}d left`
                            : locale === "ja"
                              ? `お祝い中 · 残り${daysRemaining}日`
                              : `生日庆祝中 · 剩余 ${daysRemaining} 天`}
                      </span>
                      <span className="bday-card__date">
                        {formatMonthDay(entry.month, entry.day, locale)}
                      </span>
                    </div>
                    <Link href={`/characters/${entry.member.slug}/`} className="bday-card__name">
                      {getCharacterName(entry.member, locale)}
                    </Link>
                    <span className="bday-card__band">{entry.bandLabel}</span>
                  </div>
                </div>

                <div className="bday-card__actions">
                  <button
                    type="button"
                    className={cn("bday-card__wish-btn", popping && "is-pop")}
                    onClick={() => sendWish(entry.id)}
                  >
                    <svg viewBox="0 0 20 20" fill="currentColor" className="bday-card__wish-icon" aria-hidden>
                      <path d="M10 17.2s-6.3-4.1-6.3-8.6A3.6 3.6 0 0 1 10 6.1a3.6 3.6 0 0 1 6.3 2.5c0 4.5-6.3 8.6-6.3 8.6Z" />
                    </svg>
                    <span>
                      {locale === "en"
                        ? "Send Birthday Wish"
                        : locale === "ja"
                          ? "お祝いを送る"
                          : "点亮生日祝福"}
                    </span>
                    {wishCount > 0 ? <strong className="bday-card__wish-num">{wishCount}</strong> : null}
                  </button>
                  <Link href={`/characters/${entry.member.slug}/`} className="bday-card__link">
                    {locale === "en" ? "Birthday Cards →" : locale === "ja" ? "カードを見る →" : "看角色卡面 →"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bday-wall__quiet">
          <span>
            {locale === "en"
              ? "No birthdays within the past 7 days — countdown to the next celebration below!"
              : locale === "ja"
                ? "直近7日間のお誕生日メンバーはいません。次のお誕生日をお楽しみに！"
                : "近 7 天暂无寿星，下面是最快到来的下一位成员生日倒计时："}
          </span>
        </div>
      )}

      {/* Upcoming Birthday Countdown Strip */}
      <div className="bday-countdown">
        <div className="bday-countdown__label">
          {locale === "en"
            ? "Upcoming Birthdays"
            : locale === "ja"
              ? "もうすぐお誕生日"
              : "即将到来的生日倒计时"}
        </div>
        <ul className="bday-countdown__list">
          {upcoming.map((entry) => {
            const style = { ["--bday-accent" as string]: entry.bandColor } as CSSProperties;
            return (
              <li key={entry.id}>
                <Link
                  href={`/characters/${entry.member.slug}/`}
                  className="bday-countdown__item"
                  style={style}
                >
                  <span className="bday-countdown__avatar">
                    <AssetImage
                      src={entry.member.portrait || entry.member.standing}
                      alt=""
                      variant="thumb"
                      className="bday-countdown__img"
                    />
                  </span>
                  <span className="bday-countdown__meta">
                    <strong className="bday-countdown__name">
                      {getCharacterName(entry.member, locale)}
                    </strong>
                    <span className="bday-countdown__date">
                      {formatMonthDay(entry.month, entry.day, locale)}
                    </span>
                  </span>
                  <span className="bday-countdown__days">
                    {nowDate === null
                      ? "…"
                      : entry.daysUntil === 1
                        ? locale === "en"
                          ? "Tomorrow"
                          : locale === "ja"
                            ? "明日"
                            : "明天"
                        : locale === "en"
                          ? `in ${entry.daysUntil}d`
                          : locale === "ja"
                            ? `あと${entry.daysUntil}日`
                            : `还有 ${entry.daysUntil} 天`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Collapsible 1-12 Month Full-Year Calendar */}
      {showFullYear ? (
        <div className="bday-year-grid">
          {monthGroups.map(([month, items]) => {
            const isCurrentMonth = nowDate ? nowDate.getMonth() + 1 === month : false;
            return (
              <div
                key={month}
                className={cn("bday-year-month", isCurrentMonth && "is-current")}
              >
                <div className="bday-year-month__head">
                  <strong>{locale === "en" ? `Month ${month}` : `${month}月`}</strong>
                  <span>{items.length}</span>
                </div>
                <div className="bday-year-month__items">
                  {items.map((item) => (
                    <Link
                      key={item.id}
                      href={`/characters/${item.member.slug}/`}
                      className="bday-year-chip"
                      style={{ ["--bday-accent" as string]: item.bandColor } as CSSProperties}
                    >
                      <span className="bday-year-chip__dot" aria-hidden />
                      <span className="bday-year-chip__name">
                        {getCharacterName(item.member, locale)}
                      </span>
                      <span className="bday-year-chip__day">{item.day}日</span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
