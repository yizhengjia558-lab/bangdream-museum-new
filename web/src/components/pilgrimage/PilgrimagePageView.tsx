"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES } from "@/lib/themes";
import { getBandName } from "@/lib/i18n/display";
import { assetUrl, cn } from "@/lib/utils";
import {
  haversineKm,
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
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<PilgrimageArea | "all">("all");
  const [bandFilter, setBandFilter] = useState<string>("all");
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(PILGRIMAGE_SPOTS[0].id);
  const [focusNonce, setFocusNonce] = useState(0);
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

  const selectAndFocus = useCallback((id: string) => {
    setSelectedId(id);
    setFocusNonce((n) => n + 1);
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
    let base = PILGRIMAGE_SPOTS;
    if (activeRoute) {
      const orderMap = new Map(activeRoute.spotIds.map((id, i) => [id, i]));
      base = PILGRIMAGE_SPOTS.filter((s) => orderMap.has(s.id)).sort(
        (a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0)
      );
    } else {
      if (area !== "all") base = base.filter((s) => s.area === area);
      if (bandFilter !== "all") base = base.filter((s) => s.bands.includes(bandFilter));
    }
    const q = query.trim().toLowerCase();
    if (q) {
      base = base.filter((s) => {
        const hay = `${s.name.zh} ${s.name.ja} ${s.name.en} ${s.station.zh} ${s.address} ${s.scene.zh} ${s.episodes.join(" ")}`.toLowerCase();
        return hay.includes(q);
      });
    }
    return base;
  }, [area, bandFilter, activeRoute, query]);

  const activeSpot = useMemo(() => {
    return filtered.find((s) => s.id === selectedId) || filtered[0] || PILGRIMAGE_SPOTS[0];
  }, [filtered, selectedId]);

  const activeIdx = useMemo(
    () => filtered.findIndex((s) => s.id === activeSpot.id),
    [filtered, activeSpot.id]
  );

  // Lightbox keyboard shortcuts: Escape / ArrowLeft / ArrowRight
  useEffect(() => {
    if (!lightboxSpot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxSpot(null);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const idx = filtered.findIndex((s) => s.id === lightboxSpot.id);
        if (idx === -1 || filtered.length < 2) return;
        const nextIdx =
          e.key === "ArrowRight"
            ? (idx + 1) % filtered.length
            : (idx - 1 + filtered.length) % filtered.length;
        setLightboxSpot(filtered[nextIdx]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxSpot, filtered]);

  const bandMap = useMemo(() => new Map(BAND_THEMES.map((b) => [b.slug, b])), []);
  const relevantBands = useMemo(() => {
    const slugs = new Set(PILGRIMAGE_SPOTS.flatMap((s) => s.bands));
    return BAND_THEMES.filter((b) => slugs.has(b.slug));
  }, []);

  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);
  const progressPct = Math.round((visitedIds.length / PILGRIMAGE_SPOTS.length) * 100);

  // Google Maps multi-stop directions URL for active route
  const multiStopGoogleMapsUrl = useMemo(() => {
    if (!activeRoute || filtered.length < 2) return "";
    const coords = filtered.map((s) => `${s.lat},${s.lng}`).join("/");
    return `https://www.google.com/maps/dir/${coords}`;
  }, [activeRoute, filtered]);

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
                ? "12 real Tokyo spots on an interactive street/satellite map with photo pins, CN-direct tiles, multi-stop routes, and KML export."
                : locale === "ja"
                  ? "12箇所の実景写真ピン付き実測マップ・航空写真・ルートナビ・KML書き出し・チェックイン管理。"
                  : "精选 12 处东京实景地标：真实可缩放街道 / 国内直连 / 卫星地图 + 照片气泡标点 + 多点实操路线步进 + KML 导出与本地打卡。"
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
                ⬇ {locale === "en" ? "Export KML" : "导出 KML（导入 Google/奥维地图）"}
              </button>
              <a href="https://anitabi.cn/map" target="_blank" rel="noreferrer" className="museum-pill-btn">
                Anitabi 原站 ↗
              </a>
            </div>
          </div>

          {/* Search + Curated Itineraries + Area & Band Filters */}
          <div className="events-filter-bar mb-6">
            <div className="events-filter-bar__row">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === "en"
                    ? "Search landmark, station, anime episode (e.g. Penguin, Budokan)..."
                    : "搜索地标、电车站或剧情关键词（如：企鹅、武道馆、MyGO、早稻田）..."
                }
                className="events-filter-bar__input"
              />
              <span className="events-filter-bar__count">
                {locale === "en" ? `${filtered.length} spots` : `当前显示 ${filtered.length} / ${PILGRIMAGE_SPOTS.length} 处`}
              </span>
              {(query || area !== "all" || bandFilter !== "all" || activeRouteId) && (
                <button
                  type="button"
                  className="events-filter-bar__reset"
                  onClick={() => {
                    setQuery("");
                    setArea("all");
                    setBandFilter("all");
                    setActiveRouteId(null);
                  }}
                >
                  {locale === "en" ? "Reset" : "重置筛选"}
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {locale === "en" ? "Curated Tokyo Routes" : locale === "ja" ? "おすすめ巡礼コース" : "推荐实操路线（在真实地图绘制轨迹与站间距离）"}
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
                        setBandFilter("all");
                        setSelectedId(rt.spotIds[0]);
                      }
                    }}
                  >
                    <span className="events-band-pill__dot" />
                    <span>{rt.title[locale]}</span>
                  </button>
                ))}
              </div>

              {activeRoute && filtered.length > 0 && (
                <div className="mt-1 flex flex-col gap-2.5 rounded-2xl bg-[var(--museum-bg)] p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      <strong className="text-[var(--text-primary)]">{activeRoute.duration[locale]}：</strong>
                      {activeRoute.desc[locale]}
                    </span>
                    {multiStopGoogleMapsUrl && (
                      <a
                        href={multiStopGoogleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="museum-pill-btn museum-pill-btn--primary !py-1 !text-[11px]"
                      >
                        🗺️ {locale === "en" ? "Open Full Route in Google Maps ↗" : "在 Google Maps 打开整条多点导航 ↗"}
                      </a>
                    )}
                  </div>
                  {/* Interactive Route Stepper */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {filtered.map((s, idx) => {
                      const dist =
                        idx > 0 ? haversineKm(filtered[idx - 1], s).toFixed(1) : null;
                      return (
                        <div key={s.id} className="flex items-center gap-1.5">
                          {dist && (
                            <span className="text-[10px] font-bold text-[var(--text-muted)]">
                              — {dist}km →
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => selectAndFocus(s.id)}
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-bold transition",
                              s.id === activeSpot.id
                                ? "text-white shadow-sm"
                                : "border border-[var(--glass-border)] bg-[var(--glass-bg-strong)] text-[var(--text-primary)]"
                            )}
                            style={s.id === activeSpot.id ? { background: activeRoute.color } : undefined}
                          >
                            {idx + 1}. {s.name[locale].split("（")[0].split(" &")[0]}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {!activeRoute && (
              <>
                <div className="events-filter-bar__bands" role="tablist">
                  <button
                    type="button"
                    className={cn("events-band-pill", area === "all" && "is-active")}
                    style={{ "--pill-accent": "#0ea5e9" } as React.CSSProperties}
                    onClick={() => setArea("all")}
                  >
                    {locale === "en" ? "All Areas" : locale === "ja" ? "全エリア" : "全部区域"}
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

                <div className="events-filter-bar__bands" role="group" aria-label="Band filter">
                  <button
                    type="button"
                    className={cn("events-band-pill", bandFilter === "all" && "is-active")}
                    onClick={() => setBandFilter("all")}
                  >
                    {locale === "en" ? "All Bands" : "全部相关乐队"}
                  </button>
                  {relevantBands.map((b) => (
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
              </>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="museum-card-panel py-12 text-center text-sm text-[var(--text-muted)]">
              {locale === "en" ? "No pilgrimage landmarks match your filter." : "没有找到匹配该条件的圣地地标，试试重置筛选。"}
            </div>
          ) : (
            <>
              {/* Real Interactive Tokyo Map + Rich Featured Photo Detail Card */}
              <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
                <TokyoPilgrimageMap
                  spots={filtered}
                  activeSpot={activeSpot}
                  activeRoute={activeRoute}
                  visitedIds={visitedIds}
                  locale={locale}
                  focusNonce={focusNonce}
                  onSelectSpot={selectAndFocus}
                />

                {/* Featured Rich Photo Card */}
                <div className="museum-card-panel flex flex-col gap-3.5 overflow-hidden !p-0">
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
                    {/* Prev / Next quick stepper */}
                    {filtered.length > 1 && (
                      <div className="flex items-center justify-between text-xs font-bold">
                        <button
                          type="button"
                          onClick={() =>
                            selectAndFocus(filtered[(activeIdx - 1 + filtered.length) % filtered.length].id)
                          }
                          className="text-[var(--text-secondary)] hover:text-[var(--brand-pink-ink)]"
                        >
                          ← {locale === "en" ? "Prev Spot" : "上一站"}
                        </button>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {activeIdx + 1} / {filtered.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => selectAndFocus(filtered[(activeIdx + 1) % filtered.length].id)}
                          className="text-[var(--text-secondary)] hover:text-[var(--brand-pink-ink)]"
                        >
                          {locale === "en" ? "Next Spot" : "下一站"} →
                        </button>
                      </div>
                    )}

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
                          visitedSet.has(activeSpot.id)
                            ? "!border-transparent !bg-emerald-500 !text-white"
                            : "museum-pill-btn--primary"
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
                      <a
                        href={`https://uri.amap.com/marker?position=${activeSpot.lng},${activeSpot.lat}&name=${encodeURIComponent(activeSpot.name.zh)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="museum-pill-btn"
                      >
                        高德地图 ↗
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
                      onClick={() => selectAndFocus(spot.id)}
                      className={cn(
                        "pilgrimage-card group cursor-pointer overflow-hidden !p-0",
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
            </>
          )}
        </div>
      </section>

      {/* Fullscreen Photo Lightbox with Keyboard & Arrow Nav */}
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
              <div className="flex items-center gap-1.5">
                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="museum-pill-btn !px-3"
                      onClick={() => {
                        const i = filtered.findIndex((s) => s.id === lightboxSpot.id);
                        setLightboxSpot(filtered[(i - 1 + filtered.length) % filtered.length]);
                      }}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="museum-pill-btn !px-3"
                      onClick={() => {
                        const i = filtered.findIndex((s) => s.id === lightboxSpot.id);
                        setLightboxSpot(filtered[(i + 1) % filtered.length]);
                      }}
                    >
                      →
                    </button>
                  </>
                )}
                <button type="button" className="museum-pill-btn" onClick={() => setLightboxSpot(null)}>
                  ✕
                </button>
              </div>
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
