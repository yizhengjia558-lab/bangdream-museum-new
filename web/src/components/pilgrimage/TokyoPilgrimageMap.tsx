"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Locale } from "@/lib/i18n/types";
import { assetUrl, cn } from "@/lib/utils";
import {
  PILGRIMAGE_AREAS,
  type PilgrimageRoute,
  type PilgrimageSpot,
} from "@/data/pilgrimage-spots";

type TileStyle = "voyager" | "dark" | "gaode" | "satellite" | "osm";

const TILE_LAYERS: Record<
  TileStyle,
  {
    url: string;
    subdomains?: string[];
    attribution: string;
    label: { zh: string; ja: string; en: string };
    maxZoom: number;
  }
> = {
  voyager: {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    label: { zh: "清新街道", ja: "ストリート", en: "Voyager" },
    maxZoom: 19,
  },
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    label: { zh: "暗夜地图", ja: "ダーク", en: "Dark" },
    maxZoom: 19,
  },
  gaode: {
    url: "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
    subdomains: ["1", "2", "3", "4"],
    attribution: "&copy; AutoNavi / 高德地图",
    label: { zh: "国内直连", ja: "高徳地図", en: "CN Direct" },
    maxZoom: 18,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    label: { zh: "高清卫星", ja: "航空写真", en: "Satellite" },
    maxZoom: 18,
  },
  osm: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    label: { zh: "OSM 轨道", ja: "OSM詳細", en: "OSM Rail" },
    maxZoom: 19,
  },
};

export function TokyoPilgrimageMap({
  spots,
  activeSpot,
  activeRoute,
  visitedIds,
  locale,
  focusNonce,
  onSelectSpot,
}: {
  spots: PilgrimageSpot[];
  activeSpot: PilgrimageSpot;
  activeRoute: PilgrimageRoute | null;
  visitedIds: string[];
  locale: Locale;
  focusNonce: number;
  onSelectSpot: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const tileErrorCountRef = useRef(0);

  const [tileStyle, setTileStyle] = useState<TileStyle>("voyager");
  const [embedMode, setEmbedMode] = useState<"leaflet" | "gmaps">("leaflet");
  const [expanded, setExpanded] = useState(false);

  // Detect site theme once on mount to choose dark/light default basemap
  useEffect(() => {
    if (typeof document !== "undefined") {
      const theme = document.documentElement.getAttribute("data-theme");
      if (theme === "dark") setTileStyle("dark");
    }
  }, []);

  // Initialize Leaflet map
  useEffect(() => {
    if (embedMode !== "leaflet" || !containerRef.current) return;
    if (mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [35.712, 139.718],
      zoom: 12,
      zoomControl: false,
      scrollWheelZoom: true,
    });
    L.control.zoom({ position: "bottomright" }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, [embedMode]);

  // Recalculate map size when toggling expanded height
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t = setTimeout(() => map.invalidateSize(), 160);
    return () => clearTimeout(t);
  }, [expanded]);

  // Update tile layer when tileStyle changes (with auto-fallback to CN-direct if Carto fails)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || embedMode !== "leaflet") return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    tileErrorCountRef.current = 0;
    const cfg = TILE_LAYERS[tileStyle];
    const layer = L.tileLayer(cfg.url, {
      subdomains: cfg.subdomains ?? ["a", "b", "c"],
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    });
    layer.on("tileerror", () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current === 4 && (tileStyle === "voyager" || tileStyle === "dark" || tileStyle === "osm")) {
        setTileStyle("gaode");
      }
    });
    tileRef.current = layer.addTo(map);
  }, [tileStyle, embedMode]);

  // Update markers and route polyline
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer || embedMode !== "leaflet") return;

    layer.clearLayers();
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    const visitedSet = new Set(visitedIds);

    spots.forEach((spot, idx) => {
      const color = PILGRIMAGE_AREAS[spot.area].color;
      const isSelected = spot.id === activeSpot.id;
      const isVisited = visitedSet.has(spot.id);
      const badge = activeRoute
        ? `<span class="bd-map-pin__badge" style="background:${activeRoute.color}">${idx + 1}</span>`
        : isVisited
          ? `<span class="bd-map-pin__badge" style="background:#10b981">✓</span>`
          : "";
      const shortName = spot.name[locale].split("（")[0].split(" &")[0];
      const imgSrc = assetUrl(spot.image);

      const icon = L.divIcon({
        className: "bd-map-pin-wrapper",
        html: `
          <div class="bd-map-pin ${isSelected ? "is-selected" : ""} ${isVisited ? "is-visited" : ""}" style="--pin-color:${color}">
            <div class="bd-map-pin__thumb">
              <img src="${imgSrc}" alt="" />
            </div>
            ${badge}
            <div class="bd-map-pin__label">${shortName}</div>
          </div>
        `,
        iconSize: [52, 52],
        iconAnchor: [26, 26],
      });

      const marker = L.marker([spot.lat, spot.lng], {
        icon,
        zIndexOffset: isSelected ? 1000 : isVisited ? 300 : 100,
      });

      marker.on("click", () => {
        onSelectSpot(spot.id);
      });

      marker.addTo(layer);
    });

    if (activeRoute && spots.length >= 2) {
      const latlngs = spots.map((s) => [s.lat, s.lng] as [number, number]);
      routeLayerRef.current = L.polyline(latlngs, {
        color: activeRoute.color,
        weight: 4,
        opacity: 0.88,
        dashArray: "8 8",
      }).addTo(map);
    }
  }, [spots, activeSpot.id, activeRoute, visitedIds, locale, embedMode, onSelectSpot]);

  // Fit bounds when spot list or route changes (initial load & filter/route switches)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || embedMode !== "leaflet" || spots.length === 0) return;
    const bounds = L.latLngBounds(spots.map((s) => [s.lat, s.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [52, 52], maxZoom: 14 });
  }, [spots, activeRoute, embedMode]);

  // Smooth flyTo ONLY when user explicitly selects a spot (focusNonce > 0)
  useEffect(() => {
    if (focusNonce === 0) return;
    const map = mapRef.current;
    if (!map || embedMode !== "leaflet") return;
    map.flyTo([activeSpot.lat, activeSpot.lng], Math.max(map.getZoom(), 15), {
      duration: 0.65,
    });
  }, [focusNonce, activeSpot.lat, activeSpot.lng, embedMode]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map || spots.length === 0) return;
    const bounds = L.latLngBounds(spots.map((s) => [s.lat, s.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [52, 52], maxZoom: 14 });
  };

  return (
    <div className="relations-canvas-shell flex flex-col overflow-hidden">
      {/* Map Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--glass-border)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setEmbedMode("leaflet")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-extrabold transition",
              embedMode === "leaflet"
                ? "bg-[var(--brand-pink-cta)] text-white"
                : "border border-[var(--glass-border)] text-[var(--text-secondary)]"
            )}
          >
            🗺️ {locale === "en" ? "Interactive Map" : "实景照片地图"}
          </button>
          <button
            type="button"
            onClick={() => setEmbedMode("gmaps")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-extrabold transition",
              embedMode === "gmaps"
                ? "bg-[var(--brand-pink-cta)] text-white"
                : "border border-[var(--glass-border)] text-[var(--text-secondary)]"
            )}
          >
            📍 Google Maps {locale === "en" ? "Embed" : "嵌入"}
          </button>
        </div>

        {embedMode === "leaflet" ? (
          <div className="flex flex-wrap items-center gap-1">
            {(Object.keys(TILE_LAYERS) as TileStyle[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTileStyle(key)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold transition",
                  tileStyle === key
                    ? "bg-sky-500 text-white"
                    : "bg-[var(--museum-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {TILE_LAYERS[key].label[locale]}
              </button>
            ))}
            <button
              type="button"
              onClick={handleResetView}
              className="rounded-full bg-[var(--museum-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--brand-pink-ink)]"
              title={locale === "en" ? "Reset Tokyo overview" : "重置东京全景"}
            >
              ↺ {locale === "en" ? "Reset" : "全景"}
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="rounded-full bg-[var(--museum-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] hover:text-[var(--brand-pink-ink)]"
            >
              {expanded ? (locale === "en" ? "Shrink" : "收起") : locale === "en" ? "Expand" : "放大"}
            </button>
          </div>
        ) : (
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {locale === "en" ? "Live Google Maps pin for selected landmark" : "当前地标 Google Maps 实时地图（需海外网络）"}
          </span>
        )}
      </div>

      {/* Real Map Viewport */}
      {embedMode === "leaflet" ? (
        <div
          ref={containerRef}
          className={cn("bd-pilgrimage-leaflet-map", expanded && "!h-[72vh]")}
        />
      ) : (
        <iframe
          key={activeSpot.id}
          title={activeSpot.name[locale]}
          src={`https://maps.google.com/maps?q=${activeSpot.lat},${activeSpot.lng}&z=16&output=embed`}
          className={cn("bd-pilgrimage-leaflet-map border-0", expanded && "!h-[72vh]")}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      )}
    </div>
  );
}
