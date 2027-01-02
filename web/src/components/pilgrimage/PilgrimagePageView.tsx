"use client";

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

const VISITED_STORAGE_KEY = "bd-museum-pilgrimage-visited-v1";

export function PilgrimagePageView() {
  const { locale } = useLocale();
  const [area, setArea] = useState<PilgrimageArea | "all">("all");
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(PILGRIMAGE_SPOTS[0].id);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [lightboxSpot, setLightboxSpot] = useState<PilgrimageSpot | null>(null);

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

  // Build SVG polyline path for active itinerary route
  const routePathD = useMemo(() => {
    if (!activeRoute) return "";
    const pts = activeRoute.spotIds
      .map((id) => PILGRIMAGE_SPOTS.find((s) => s.id === id))
      .filter((s): s is PilgrimageSpot => Boolean(s));
    if (pts.length < 2) return "";
    return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.mapX} ${p.mapY}`).join(" ");
  }, [activeRoute]);

  return (
    <div className="museum-page pilgrimage-page relative min-h-screen pb-24">
      <BandBackButton color="#0ea5e9" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-10 sm:pt-32">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Tokyo Pilgrimage Handbook" : locale === "ja" ? "聖地巡礼ガイド＆マップ" : "BanG Dream! 东京圣地巡礼图文指南"}
            subtitle={
              locale === "en"
                ? "10 iconic real-life Tokyo spots with photography, train transit, curated routes, and personal check-in progress."
                : locale === "ja"
                  ? "池袋・早稲田・下北沢・日本武道館の実景写真・アクセス・おすすめコース・訪問チェックリストを完全収録。"
                  : "精选池袋（MyGO!!!!!）、早稻田（Poppin'Party）、下北沢（Afterglow）与日本武道馆 10 大实景地标，附高清实拍、电车交通、推荐一日路线与本地打卡进度。"
            }
          />

          {/* Check-in Progress Banner */}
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
              <p className="text-xs text-[var(--text-muted)]">
                {locale === "en"
                  ? "Tap “Check In” on any landmark to record your Tokyo trip locally."
                  : "点击任意地标上的「打卡」按钮即可在本地记录你的东京圣地巡礼足迹。"}
              </p>
            </div>
            <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--museum-bg)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-pink-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Curated Itineraries + Area Filters */}
          <div className="events-filter-bar mb-6">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {locale === "en" ? "Curated Tokyo Routes" : locale === "ja" ? "おすすめ巡礼コース" : "推荐实操路线（点击在地图连线）"}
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

          {/* Interactive Map + Rich Featured Photo Detail Card */}
          <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
            <div className="relations-canvas-shell flex flex-col justify-between p-4">
              <div className="mb-2 flex items-center justify-between text-xs font-bold text-[var(--text-muted)]">
                <span>🗺️ {locale === "en" ? "Tokyo Schematic Rail Map (Click any pin)" : "东京圣地轨道示意图（点击标点切换实景详情）"}</span>
                <span>{filtered.length} {locale === "en" ? "spots" : "处地标"}</span>
              </div>
              <svg viewBox="0 0 720 390" className="relations-svg" role="img" aria-label="Tokyo BanG Dream Pilgrimage Map">
                {/* Yamanote Loop */}
                <ellipse
                  cx="420"
                  cy="218"
                  rx="172"
                  ry="124"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.34)"
                  strokeWidth="6"
                  strokeDasharray="10 6"
                />
                {/* Toden Arakawa Line */}
                <path
                  d="M 385 210 Q 420 145 530 62"
                  fill="none"
                  stroke="rgba(255, 90, 122, 0.55)"
                  strokeWidth="4"
                />
                {/* Inokashira / Odakyu Line */}
                <path
                  d="M 190 326 Q 255 322 320 318"
                  fill="none"
                  stroke="rgba(230, 57, 70, 0.45)"
                  strokeWidth="4"
                />

                {/* Active Route Connector */}
                {routePathD && activeRoute && (
                  <path
                    d={routePathD}
                    fill="none"
                    stroke={activeRoute.color}
                    strokeWidth="4.5"
                    strokeDasharray="8 5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                <text x="572" y="128" fill="var(--text-muted)" fontSize="11" fontWeight="700">
                  JR 山手线
                </text>
                <text x="480" y="146" fill="var(--brand-pink-ink)" fontSize="11" fontWeight="700">
                  都电荒川线
                </text>

                {filtered.map((spot, idx) => {
                  const color = PILGRIMAGE_AREAS[spot.area].color;
                  const active = spot.id === activeSpot.id;
                  const visited = visitedSet.has(spot.id);
                  return (
                    <g
                      key={spot.id}
                      transform={`translate(${spot.mapX}, ${spot.mapY})`}
                      className="cursor-pointer"
                      onClick={() => setSelectedId(spot.id)}
                    >
                      {active && <circle r="22" fill={color} fillOpacity="0.22" />}
                      <circle
                        r={active ? 13 : 9.5}
                        fill={visited ? "#10b981" : color}
                        stroke="#ffffff"
                        strokeWidth={active ? 3 : 2}
                      />
                      {activeRoute ? (
                        <text
                          textAnchor="middle"
                          dy="0.35em"
                          fill="#ffffff"
                          fontSize="10"
                          fontWeight="800"
                        >
                          {idx + 1}
                        </text>
                      ) : visited ? (
                        <text textAnchor="middle" dy="0.35em" fill="#ffffff" fontSize="10" fontWeight="800">
                          ✓
                        </text>
                      ) : null}
                      <text
                        x="0"
                        y={active ? -19 : -15}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize={active ? 11.5 : 10}
                        fontWeight={active ? 800 : 700}
                      >
                        {spot.name[locale].split("（")[0].split(" &")[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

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
                  <div>
                    <strong className="text-[var(--text-primary)]">📍 {locale === "en" ? "Address" : "详细地址"}：</strong>
                    {activeSpot.address}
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
                  <a href="https://anitabi.cn/map" target="_blank" rel="noreferrer" className="museum-pill-btn">
                    Anitabi 对照 ↗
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
                <p className="text-xs text-[var(--text-muted)]">{lightboxSpot.photoCaption[locale]} · {lightboxSpot.address}</p>
              </div>
              <button type="button" className="museum-pill-btn" onClick={() => setLightboxSpot(null)}>
                ✕
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(lightboxSpot.image)}
              alt={lightboxSpot.name[locale]}
              className="max-h-[70vh] w-full rounded-2xl object-contain bg-black/80"
            />
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{lightboxSpot.scene[locale]}</p>
          </div>
        </div>
      )}
    </div>
  );
}
