"use client";

import { useMemo, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES } from "@/lib/themes";
import { getBandName } from "@/lib/i18n/display";
import {
  PILGRIMAGE_AREAS,
  PILGRIMAGE_SPOTS,
  type PilgrimageArea,
} from "@/data/pilgrimage-spots";
import { cn } from "@/lib/utils";

export function PilgrimagePageView() {
  const { locale } = useLocale();
  const [area, setArea] = useState<PilgrimageArea | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(PILGRIMAGE_SPOTS[0].id);

  const filtered = useMemo(() => {
    if (area === "all") return PILGRIMAGE_SPOTS;
    return PILGRIMAGE_SPOTS.filter((s) => s.area === area);
  }, [area]);

  const activeSpot = useMemo(() => {
    return filtered.find((s) => s.id === selectedId) || filtered[0] || PILGRIMAGE_SPOTS[0];
  }, [filtered, selectedId]);

  const bandMap = useMemo(() => new Map(BAND_THEMES.map((b) => [b.slug, b])), []);

  return (
    <div className="museum-page pilgrimage-page relative min-h-screen pb-24">
      <BandBackButton color="#0ea5e9" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-10 sm:pt-32">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Tokyo Pilgrimage Map" : locale === "ja" ? "聖地巡礼マップ" : "BanG Dream! 东京圣地巡礼指南"}
            subtitle={
              locale === "en"
                ? "Real-life landmarks across Ikebukuro, Waseda, Shimokitazawa, and Nippon Budokan — with scene notes and one-click map navigation."
                : locale === "ja"
                  ? "池袋・早稲田・下北沢・日本武道館など作中の舞台スポットを地図と解説付きでガイド。"
                  : "整理池袋（MyGO!!!!!）、早稻田（Poppin'Party）、下北沢（Afterglow）与日本武道馆等经典取景地，支持地图点选与一键外部导航 / Anitabi 实景对照。"
            }
          />

          {/* Area tabs */}
          <div className="events-filter-bar mt-6">
            <div className="events-filter-bar__bands" role="tablist">
              <button
                type="button"
                className={cn("events-band-pill", area === "all" && "is-active")}
                style={{ "--pill-accent": "#0ea5e9" } as React.CSSProperties}
                onClick={() => setArea("all")}
              >
                {locale === "en" ? "All Areas" : locale === "ja" ? "全エリア" : "全部区域"} ({PILGRIMAGE_SPOTS.length})
              </button>
              {(Object.keys(PILGRIMAGE_AREAS) as PilgrimageArea[]).map((key) => {
                const meta = PILGRIMAGE_AREAS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={cn("events-band-pill", area === key && "is-active")}
                    style={{ "--pill-accent": meta.color } as React.CSSProperties}
                    onClick={() => setArea(area === key ? "all" : key)}
                  >
                    <span className="events-band-pill__dot" />
                    <span>{meta.label[locale]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Schematic Interactive Tokyo Map + Active Spot Focus */}
          <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="relations-canvas-shell p-4">
              <svg viewBox="0 0 760 400" className="relations-svg" role="img" aria-label="Tokyo BanG Dream Pilgrimage Map">
                {/* Stylized Yamanote & Toden Arakawa schematic lines */}
                <ellipse
                  cx="420"
                  cy="225"
                  rx="175"
                  ry="128"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.35)"
                  strokeWidth="6"
                  strokeDasharray="10 6"
                />
                <path
                  d="M 385 205 Q 410 150 515 72"
                  fill="none"
                  stroke="rgba(255, 90, 122, 0.55)"
                  strokeWidth="4"
                />
                <path
                  d="M 205 325 Q 270 322 330 315"
                  fill="none"
                  stroke="rgba(230, 57, 70, 0.45)"
                  strokeWidth="4"
                />
                <text x="580" y="130" fill="var(--text-muted)" fontSize="11" fontWeight="700">
                  JR Yamanote Loop
                </text>
                <text x="455" y="150" fill="var(--brand-pink-ink)" fontSize="11" fontWeight="700">
                  都电荒川线 (Toden)
                </text>

                {filtered.map((spot) => {
                  const color = PILGRIMAGE_AREAS[spot.area].color;
                  const active = spot.id === activeSpot.id;
                  return (
                    <g
                      key={spot.id}
                      transform={`translate(${spot.mapX}, ${spot.mapY})`}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(spot.id)}
                    >
                      {active && (
                        <circle r="22" fill={color} fillOpacity="0.22" />
                      )}
                      <circle
                        r={active ? 11 : 8}
                        fill={color}
                        stroke="#ffffff"
                        strokeWidth={active ? 3 : 2}
                      />
                      <text
                        x="0"
                        y={active ? -18 : -14}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize={active ? 12 : 10.5}
                        fontWeight={active ? 800 : 700}
                      >
                        {spot.name[locale].split("（")[0].split(" &")[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="museum-card-panel flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-3 py-1 text-xs font-extrabold text-white"
                    style={{ background: PILGRIMAGE_AREAS[activeSpot.area].color }}
                  >
                    {PILGRIMAGE_AREAS[activeSpot.area].label[locale]}
                  </span>
                  {activeSpot.bands.map((slug) => {
                    const b = bandMap.get(slug as never);
                    if (!b) return null;
                    return (
                      <span
                        key={slug}
                        className="rounded-full border border-[var(--glass-border)] px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ color: b.colors.primary }}
                      >
                        {getBandName(b, locale)}
                      </span>
                    );
                  })}
                </div>

                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{activeSpot.name[locale]}</h3>
                <p className="text-xs font-semibold text-[var(--text-muted)]">
                  📍 {activeSpot.address} ({activeSpot.lat.toFixed(4)}, {activeSpot.lng.toFixed(4)})
                </p>

                <div className="rounded-2xl bg-[var(--museum-bg)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)]">
                  <strong className="mb-1 block text-xs uppercase tracking-wider text-[var(--brand-pink-ink)]">
                    {locale === "en" ? "Featured Scene" : locale === "ja" ? "作中シーン" : "动画 / 企划出处"}
                  </strong>
                  {activeSpot.scene[locale]}
                </div>

                <div className="rounded-2xl border border-dashed border-[var(--glass-border-strong)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="mb-1 block text-[var(--text-primary)]">
                    {locale === "en" ? "Pilgrimage Tip" : locale === "ja" ? "巡礼メモ" : "打卡建议"}
                  </strong>
                  {activeSpot.tip[locale]}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${activeSpot.lat},${activeSpot.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="museum-pill-btn museum-pill-btn--primary"
                >
                  Google Maps ↗
                </a>
                <a
                  href={`https://maps.apple.com/?ll=${activeSpot.lat},${activeSpot.lng}&q=${encodeURIComponent(activeSpot.name.ja)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="museum-pill-btn"
                >
                  Apple Maps ↗
                </a>
                <a
                  href="https://anitabi.cn/map"
                  target="_blank"
                  rel="noreferrer"
                  className="museum-pill-btn"
                >
                  Anitabi 实景对照 ↗
                </a>
              </div>
            </div>
          </div>

          {/* All Spot Cards */}
          <div className="pilgrimage-grid">
            {filtered.map((spot) => {
              const color = PILGRIMAGE_AREAS[spot.area].color;
              const isSelected = spot.id === activeSpot.id;
              return (
                <article
                  key={spot.id}
                  onClick={() => setSelectedId(spot.id)}
                  className={cn(
                    "pilgrimage-card cursor-pointer",
                    isSelected && "ring-2 ring-[var(--brand-pink)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white" style={{ background: color }}>
                      {PILGRIMAGE_AREAS[spot.area].label[locale]}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {spot.lat.toFixed(3)}, {spot.lng.toFixed(3)}
                    </span>
                  </div>
                  <h4 className="text-base font-extrabold text-[var(--text-primary)]">{spot.name[locale]}</h4>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{spot.scene[locale]}</p>
                  <div className="mt-auto flex items-center justify-between pt-2 text-xs font-bold">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[var(--brand-pink-ink)] hover:underline"
                    >
                      {locale === "en" ? "Open in Maps ↗" : "地图导航 ↗"}
                    </a>
                    <span className="text-[var(--text-muted)]">{spot.address.slice(0, 14)}…</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
