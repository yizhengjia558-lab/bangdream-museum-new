"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES } from "@/lib/themes";
import { getBandName } from "@/lib/i18n/display";
import { assetUrl, cn } from "@/lib/utils";
import {
  PILGRIMAGE_AREAS,
  PILGRIMAGE_ROUTES,
  PILGRIMAGE_SPOTS,
  type PilgrimageArea,
  type PilgrimageSpot,
} from "@/data/pilgrimage-spots";

const TokyoPilgrimageMap = dynamic(
  () => import("@/components/pilgrimage/TokyoPilgrimageMap").then((m) => m.TokyoPilgrimageMap),
  {
    ssr: false,
    loading: () => (
      <div className="relations-canvas-shell flex h-[520px] items-center justify-center text-sm font-bold text-[var(--text-muted)]">
        正在加载东京真实街道地图...
      </div>
    ),
  }
);

const VISITED_STORAGE_KEY = "bd-museum-pilgrimage-visited-v1";

function buildKml(spots: PilgrimageSpot[], title: string): string {
  const placemarks = spots
    .map(
      (s) => `    <Placemark>
      <name>${s.name.zh.replace(/&/g, "&amp;")}</name>
      <description>${s.scene.zh.replace(/&/g, "&amp;")}</description>
      <Point><coordinates>${s.lng},${s.lat},0</coordinates></Point>
    </Placemark>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${title.replace(/&/g, "&amp;")}</name>
${placemarks}
  </Document>
</kml>`;
}

export function PilgrimagePageView() {
  const { locale } = useLocale();
  const [area, setArea] = useState<PilgrimageArea | "all">("all");
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(PILGRIMAGE_SPOTS[0].id);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [lightboxSpot, setLightboxSpot] = useState<PilgrimageSpot | null>(null);
  const [copiedCoord, setCopiedCoord] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(VISITED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setVisitedIds(parsed.filter((x): x is string => typeof x === "string"));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleVisited = (id: string) => {
    setVisitedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeRoute = useMemo(
    () => PILGRIMAGE_ROUTES.find((r) => r.id === activeRouteId) || null,
    [activeRouteId]
  );

  const filtered = useMemo(() => {
    if (activeRoute) {
      const orderMap = new Map(activeRoute.spotIds.map((id, i) => [id, i]));
      return PILGRIMAGE_SPOTS.filter((s) => orderMap.has(s.id)).sort(
        (a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0)
      );
    }
    if (area === "all") return PILGRIMAGE_SPOTS;
    return PILGRIMAGE_SPOTS.filter((s) => s.area === area);
  }, [area, activeRoute]);

  const activeSpot = useMemo(() => {
    return filtered.find((s) => s.id === selectedId) || filtered[0] || PILGRIMAGE_SPOTS[0];
  }, [filtered, selectedId]);

  const bandMap = useMemo(() => new Map(BAND_THEMES.map((b) => [b.slug, b])), []);
  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);
  const progressPct = Math.round((visitedIds.length / PILGRIMAGE_SPOTS.length) * 100);

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(`${activeSpot.lat}, ${activeSpot.lng}`);
      setCopiedCoord(true);
      setTimeout(() => setCopiedCoord(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleExportKml = () => {
    const kml = buildKml(
      filtered,
      activeRoute ? activeRoute.title.zh : "BanG Dream! 东京圣地巡礼地图"
    );
    const blob = new Blob([kml], { type: "application/vnd.google-earth.kml+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bangdream-tokyo-pilgrimage.kml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="museum-page pilgrimage-page relative min-h-screen pb-24">
      <BandBackButton color="#0ea5e9" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-10 sm:pt-32">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Tokyo Pilgrimage Handbook" : locale === "ja" ? "聖地巡礼ガイド＆マップ" : "BanG Dream! 东京圣地巡礼图文地图"}
            subtitle={
              locale === "en"
                ? "Real interactive Tokyo street & satellite map with photo pins, Google Maps embed, curated routes, and KML export."
                : locale === "ja"
                  ? "写真ピン付き実測マップ・航空写真・Googleマップ埋め込み・おすすめコース・KML書き出し対応。"
                  : "参考 Anitabi 交互架构：真实可缩放东京街道 / 卫星地图 + 实景照片气泡标点 + Google Maps 实时嵌入 + KML 路线导出与本地打卡进度。"
            }
          />

          {/* Check-in Progress + KML Export Banner */}
          <div className="museum-card-panel mt-6 mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-[var(--text-primary)]">
                  {locale === "en" ? "My Pilgrimage Check-ins" : locale === "ja" ? "聖地巡礼チェックイン進捗" : "我的圣地巡礼打卡进度"}
                </span>
                <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-extrabold text-sky-600 dark:text-sky-300">
                  {visitedIds.length} / {PILGRIMAGE_SPOTS.length} ({progressPct}%)
                </span>
              </div>
              <div className="mt-1 h-2 w-60 max-w-full overflow-hidden rounded-full bg-[var(--museum-bg)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-pink-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleExportKml} className="museum-pill-btn">
                ⬇ {locale === "en" ? "Export KML (Google My Maps)" : "导出 KML 路线（可导入 Google / 奥维地图）"}
              </button>
              <a href="https://anitabi.cn/map" target="_blank" rel="noreferrer" className="museum-pill-btn">
                Anitabi 原站 ↗
              </a>
            </div>
          </div>

          {/* Curated Itineraries + Area Filters */}
          <div className="events-filter-bar mb-6">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {locale === "en" ? "Curated Tokyo Routes" : locale === "ja" ? "おすすめ巡礼コース" : "推荐实操路线（在真实地图绘制轨迹）"}
              </span>
              <div className="events-filter-bar__bands" role="group">
                <button
                  type="button"
                  className={cn("events-band-pill", activeRouteId === null && "is-active")}
                  style={{ "--pill-accent": "#0ea5e9" } as React.CSSProperties}
                  onClick={() => setActiveRouteId(null)}
                >
                  {locale === "en" ? "Free Explore" : "自由浏览全部"}
                </button>
                {PILGRIMAGE_ROUTES.map((rt) => (
                  <button
                    key={rt.id}
                    type="button"
                    className={cn("events-band-pill", activeRouteId === rt.id && "is-active")}
                    style={{ "--pill-accent": rt.color } as React.CSSProperties}
                    onClick={() => {
                      const next = activeRouteId === rt.id ? null : rt.id;
                      setActiveRouteId(next);
                      if (next) {
                        setArea("all");
                        setSelectedId(rt.spotIds[0]);
                      }
                    }}
                  >
                    <span className="events-band-pill__dot" />
                    <span>{rt.title[locale]}</span>
                  </button>
                ))}
              </div>
              {activeRoute && (
                <div className="mt-1 rounded-xl bg-[var(--museum-bg)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">{activeRoute.duration[locale]}：</strong>
                  {activeRoute.desc[locale]}
                </div>
              )}
            </div>

            {!activeRoute && (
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
            )}
          </div>

          {/* Real Interactive Tokyo Map + Rich Featured Photo Detail Card */}
          <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
            <TokyoPilgrimageMap
              spots={filtered}
              activeSpot={activeSpot}
              activeRoute={activeRoute}
              visitedIds={visitedIds}
              locale={locale}
              onSelectSpot={setSelectedId}
            />

            {/* Featured Rich Photo Card */}
            <div className="museum-card-panel flex flex-col gap-3.5 !p-0 overflow-hidden">
              <div
                className="group relative aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-black/20"
                onClick={() => setLightboxSpot(activeSpot)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={assetUrl(activeSpot.image)}
                  alt={activeSpot.name[locale]}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  <span
                    className="rounded-full px-3 py-1 text-[11px] font-extrabold text-white shadow"
                    style={{ background: PILGRIMAGE_AREAS[activeSpot.area].color }}
                  >
                    {PILGRIMAGE_AREAS[activeSpot.area].label[locale]}
                  </span>
                  {visitedSet.has(activeSpot.id) && (
                    <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow">
                      ✓ {locale === "en" ? "Checked In" : "已打卡"}
                    </span>
                  )}
                </div>
                <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white">
                  🔍 {locale === "en" ? "Zoom" : "查看大图"}
                </span>
                <div className="absolute inset-x-4 bottom-3 text-white">
                  <p className="text-[11px] font-semibold text-white/80">{activeSpot.photoCaption[locale]}</p>
                  <h3 className="text-lg font-extrabold leading-snug">{activeSpot.name[locale]}</h3>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 px-5 pb-5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeSpot.bands.map((slug) => {
                    const b = bandMap.get(slug as never);
                    if (!b) return null;
                    return (
                      <span
                        key={slug}
                        className="rounded-full border border-[var(--glass-border)] px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ color: b.colors.primary }}
                      >
                        ★ {getBandName(b, locale)}
                      </span>
                    );
                  })}
                  {activeSpot.episodes.map((ep) => (
                    <span
                      key={ep}
                      className="rounded-full bg-[var(--museum-bg)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--text-muted)]"
                    >
                      {ep}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 rounded-2xl bg-[var(--museum-bg)] p-3 text-xs text-[var(--text-secondary)]">
                  <div>
                    <strong className="text-[var(--text-primary)]">🚃 {locale === "en" ? "Transit" : "电车交通"}：</strong>
                    {activeSpot.station[locale]}
                  </div>
                  <div>
                    <strong className="text-[var(--text-primary)]">🕒 {locale === "en" ? "Best Time" : "推荐时段"}：</strong>
                    {activeSpot.bestTime[locale]}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      <strong className="text-[var(--text-primary)]">📍 {locale === "en" ? "Coords" : "精确坐标"}：</strong>
                      {activeSpot.lat.toFixed(4)}, {activeSpot.lng.toFixed(4)}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCoords}
                      className="shrink-0 rounded-full border border-[var(--glass-border)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand-pink-ink)]"
                    >
                      {copiedCoord ? "✓ 已复制" : "复制坐标"}
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[var(--text-primary)]">{activeSpot.scene[locale]}</p>

                <div className="rounded-xl border border-dashed border-[var(--glass-border-strong)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--brand-pink-ink)]">💡 {locale === "en" ? "Tip" : "巡礼贴士"}：</strong>
                  {activeSpot.tip[locale]}
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleVisited(activeSpot.id)}
                    className={cn(
                      "museum-pill-btn",
                      visitedSet.has(activeSpot.id) ? "!bg-emerald-500 !border-transparent !text-white" : "museum-pill-btn--primary"
                    )}
                  >
                    {visitedSet.has(activeSpot.id)
                      ? locale === "en"
                        ? "✓ Checked In"
                        : "✓ 已打卡"
                      : locale === "en"
                        ? "+ Check In"
                        : "+ 标记已打卡"}
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${activeSpot.lat},${activeSpot.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="museum-pill-btn"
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
                </div>
              </div>
            </div>
          </div>

          {/* Illustrated Photo Gallery Grid */}
          <div className="pilgrimage-grid">
            {filtered.map((spot, idx) => {
              const color = PILGRIMAGE_AREAS[spot.area].color;
              const isSelected = spot.id === activeSpot.id;
              const visited = visitedSet.has(spot.id);
              return (
                <article
                  key={spot.id}
                  onClick={() => setSelectedId(spot.id)}
                  className={cn(
                    "pilgrimage-card group cursor-pointer !p-0 overflow-hidden",
                    isSelected && "ring-2 ring-[var(--brand-pink)]"
                  )}
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/15">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetUrl(spot.image)}
                      alt={spot.name[locale]}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                    <span
                      className="absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold text-white shadow"
                      style={{ background: color }}
                    >
                      {activeRoute ? `STEP ${idx + 1}` : PILGRIMAGE_AREAS[spot.area].label[locale]}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleVisited(spot.id);
                      }}
                      className={cn(
                        "absolute top-2.5 right-2.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold shadow transition",
                        visited ? "bg-emerald-500 text-white" : "bg-black/55 text-white hover:bg-black/75"
                      )}
                    >
                      {visited ? "✓ 已打卡" : "+ 打卡"}
                    </button>
                    <p className="absolute inset-x-3 bottom-2 text-[11px] font-semibold text-white/90">
                      🚃 {spot.station[locale]}
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h4 className="text-base font-extrabold text-[var(--text-primary)]">{spot.name[locale]}</h4>
                    <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {spot.scene[locale]}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2 text-xs font-bold">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxSpot(spot);
                        }}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        🔍 {locale === "en" ? "Photo" : "看大图"}
                      </button>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[var(--brand-pink-ink)] hover:underline"
                      >
                        {locale === "en" ? "Open Maps ↗" : "一键导航 ↗"}
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Fullscreen Photo Lightbox */}
      {lightboxSpot && (
        <div
          className="chart-preview-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSpot(null)}
        >
          <div className="chart-preview-modal !max-w-4xl !p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-extrabold text-[var(--text-primary)]">{lightboxSpot.name[locale]}</h4>
                <p className="text-xs text-[var(--text-muted)]">
                  {lightboxSpot.photoCaption[locale]} · {lightboxSpot.address}
                </p>
              </div>
              <button type="button" className="museum-pill-btn" onClick={() => setLightboxSpot(null)}>
                ✕
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(lightboxSpot.image)}
              alt={lightboxSpot.name[locale]}
              className="max-h-[70vh] w-full rounded-2xl bg-black/80 object-contain"
            />
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{lightboxSpot.scene[locale]}</p>
          </div>
        </div>
      )}
    </div>
  );
}
