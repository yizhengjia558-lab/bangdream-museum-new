"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBandName } from "@/lib/i18n/display";
import { BAND_THEMES, getBandBySlug } from "@/lib/themes";
import { maybeProxyBestdoriUrl } from "@/lib/live2d-proxy";
import { cn } from "@/lib/utils";

export interface ChronicleEventItem {
  id: number;
  name: { zh: string; ja: string; en: string };
  eventType: string;
  banner: string | null;
  cnStart: string | null;
  jpStart: string | null;
  attribute: string | null;
  bandSlugs: string[];
  primaryBandSlug: string | null;
  isBoxEvent: boolean;
}

const EVENT_TYPE_LABELS: Record<string, { zh: string; en: string; ja: string }> = {
  story: { zh: "常规协力", en: "Normal", ja: "通常" },
  versus: { zh: "竞演LIVE", en: "VS Live", ja: "対バン" },
  vs_live: { zh: "竞演LIVE", en: "VS Live", ja: "対バン" },
  live_try: { zh: "试炼LIVE", en: "Live Try", ja: "ライブトライ" },
  challenge: { zh: "挑战LIVE", en: "Challenge", ja: "チャレンジ" },
  mission_live: { zh: "任务LIVE", en: "Mission", ja: "ミッション" },
  festival: { zh: "5v5 祭典", en: "Team Live", ja: "チームライブ" },
  medley: { zh: "串烧LIVE", en: "Medley", ja: "メドレー" },
};

const ATTR_COLORS: Record<string, { color: string; label: string }> = {
  powerful: { color: "#ff3b6b", label: "Powerful" },
  power: { color: "#ff3b6b", label: "Powerful" },
  cool: { color: "#3b82f6", label: "Cool" },
  pure: { color: "#10b981", label: "Pure" },
  happy: { color: "#f59e0b", label: "Happy" },
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function BandChronicleTimeline({
  events,
  lockedBandSlug,
  accentColor,
}: {
  events: ChronicleEventItem[];
  lockedBandSlug?: string;
  accentColor?: string;
}) {
  const { locale } = useLocale();
  const [selectedBand, setSelectedBand] = useState<string>(lockedBandSlug || "all");
  const [boxOnly, setBoxOnly] = useState<boolean>(false);
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(18);

  const activeBand = lockedBandSlug || selectedBand;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((ev) => {
        // Strictly separate CN and JP server events — never mix JP-only events into CN timeline
        if (server === "cn" && !ev.cnStart) return false;
        if (server === "jp" && !ev.jpStart) return false;
        if (activeBand !== "all" && !ev.bandSlugs.includes(activeBand)) return false;
        if (boxOnly && !ev.isBoxEvent) return false;
        if (q) {
          const hay = `${ev.id} ${ev.name.zh} ${ev.name.ja} ${ev.name.en}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const da = Date.parse((server === "cn" ? a.cnStart : a.jpStart) || "") || 0;
        const db = Date.parse((server === "cn" ? b.cnStart : b.jpStart) || "") || 0;
        return db - da || b.id - a.id;
      });
  }, [events, activeBand, boxOnly, server, query]);

  const shown = filtered.slice(0, visible);

  const localizeTitle = (ev: ChronicleEventItem) =>
    locale === "ja" ? ev.name.ja || ev.name.zh : locale === "en" ? ev.name.en || ev.name.zh : ev.name.zh || ev.name.ja;

  const localizeMode = (t: string) => {
    const m = EVENT_TYPE_LABELS[t];
    if (!m) return t;
    return locale === "ja" ? m.ja : locale === "en" ? m.en : m.zh;
  };

  return (
    <div
      className="chronicle-wrap"
      style={{ ["--chronicle-accent" as string]: accentColor || "#ff5a7a" }}
    >
      <GlassPanel className="stamps-toolbar mb-6 p-5 sm:p-6">
        <div className="stamps-toolbar__top">
          <div className="comics-type-tabs" role="group" aria-label="Event scope">
            <button
              type="button"
              className={cn("comics-type-btn", !boxOnly && "is-active")}
              onClick={() => {
                setBoxOnly(false);
                setVisible(18);
              }}
            >
              全部活动 ({filtered.length})
            </button>
            <button
              type="button"
              className={cn("comics-type-btn", boxOnly && "is-active")}
              onClick={() => {
                setBoxOnly(true);
                setVisible(18);
              }}
            >
              仅看乐队箱活
            </button>
          </div>

          <div className="stamps-server-toggle" role="tablist" aria-label="Timeline server">
            <button
              type="button"
              role="tab"
              aria-selected={server === "cn"}
              className={cn("stamps-server-btn", server === "cn" && "is-active")}
              onClick={() => setServer("cn")}
            >
              国服时间线
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={server === "jp"}
              className={cn("stamps-server-btn", server === "jp" && "is-active")}
              onClick={() => setServer("jp")}
            >
              日服时间线
            </button>
          </div>
        </div>

        <div className="stamps-search-wrap mt-3">
          <input
            type="search"
            className="stamps-search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(18);
            }}
            placeholder="搜索活动标题或编号（如：Sakura、晨曦、Roselia、332）..."
          />
        </div>

        {!lockedBandSlug ? (
          <div className="stamps-chip-row mt-3">
            <button
              type="button"
              className={cn("music-page__chip", selectedBand === "all" && "music-page__chip--active")}
              onClick={() => {
                setSelectedBand("all");
                setVisible(18);
              }}
            >
              全部乐队
            </button>
            {BAND_THEMES.map((band) => (
              <button
                key={band.slug}
                type="button"
                className={cn("music-page__chip", selectedBand === band.slug && "music-page__chip--active")}
                style={selectedBand === band.slug ? { borderColor: band.colors.primary } : undefined}
                onClick={() => {
                  setSelectedBand(band.slug);
                  setVisible(18);
                }}
              >
                <span className="favorites-band-dot" style={{ background: band.colors.primary }} aria-hidden />
                {getBandName(band, locale)}
              </button>
            ))}
          </div>
        ) : null}
      </GlassPanel>

      {shown.length === 0 ? (
        <GlassPanel className="p-10 text-center">
          <p className="text-[var(--text-secondary)]">没有找到符合条件的活动记录。</p>
        </GlassPanel>
      ) : (
        <>
          <ol className="chronicle-list">
            {shown.map((ev) => {
              const band = ev.primaryBandSlug ? getBandBySlug(ev.primaryBandSlug) : undefined;
              const nodeColor = accentColor || band?.colors.primary || "#ff5a7a";
              const dateStr = formatDate(server === "cn" ? ev.cnStart : ev.jpStart);
              const attr = ev.attribute ? ATTR_COLORS[ev.attribute.toLowerCase()] : undefined;
              return (
                <li
                  key={ev.id}
                  className="chronicle-item"
                  style={{ ["--node-color" as string]: nodeColor }}
                >
                  <div className="chronicle-item__rail" aria-hidden>
                    <span className="chronicle-item__dot" />
                  </div>

                  <Link href={`/events/${ev.id}/`} prefetch={false} className="chronicle-card">
                    {ev.banner ? (
                      <div className="chronicle-card__banner">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={maybeProxyBestdoriUrl(ev.banner)}
                          alt={localizeTitle(ev)}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    ) : null}

                    <div className="chronicle-card__body">
                      <div className="chronicle-card__meta">
                        <span className="chronicle-card__date">{dateStr}</span>
                        <span className="chronicle-card__id">Event #{ev.id}</span>
                        <span className="chronicle-card__mode">{localizeMode(ev.eventType)}</span>
                        {ev.isBoxEvent ? <span className="chronicle-card__box">箱活</span> : null}
                        {attr ? (
                          <span className="chronicle-card__attr" style={{ color: attr.color }}>
                            ● {attr.label}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="chronicle-card__title">{localizeTitle(ev)}</h3>
                      <div className="chronicle-card__bands">
                        {ev.bandSlugs.map((slug) => {
                          const b = getBandBySlug(slug);
                          if (!b) return null;
                          return (
                            <span
                              key={slug}
                              className="chronicle-card__band-pill"
                              style={{ borderColor: `${b.colors.primary}66`, color: b.colors.primary }}
                            >
                              {getBandName(b, locale)}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>

          {visible < filtered.length ? (
            <div className="mt-10 flex justify-center">
              <GlassButton variant="ghost" onClick={() => setVisible((v) => v + 24)}>
                加载更多历代活动（剩余 {filtered.length - visible} 期）
              </GlassButton>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
