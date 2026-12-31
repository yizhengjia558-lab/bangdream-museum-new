"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SongData } from "@/lib/data-types";
import type { Locale } from "@/lib/i18n/types";
import {
  formatSongTime,
  getSongAltTitle,
  getSongCredit,
  getSongEfficiencyMeta,
  getSongTitle,
  resolveSongBand,
} from "@/lib/songs";
import { getBandName } from "@/lib/i18n/display";
import { SongJacketImage } from "@/components/music/SongJacketImage";
import { cn } from "@/lib/utils";

type DiffKey = "easy" | "normal" | "hard" | "expert" | "special";

interface ChartNote {
  type: string;
  beat?: number;
  bpm?: number;
  lane?: number;
  flick?: boolean;
  skill?: boolean;
  charge?: boolean;
  connections?: Array<{ beat: number; lane: number; flick?: boolean; hidden?: boolean }>;
}

interface BestdoriSongDetail {
  notes?: Record<string, number>;
  bpm?: Record<string, Array<{ bpm: number; start: number; end: number }>>;
}

const DIFF_ORDER: DiffKey[] = ["easy", "normal", "hard", "expert", "special"];
const DIFF_COLORS: Record<DiffKey, string> = {
  easy: "#3b82f6",
  normal: "#22c55e",
  hard: "#f59e0b",
  expert: "#ef4444",
  special: "#c026d3",
};

async function fetchBestdoriJson<T>(apiPath: string): Promise<T | null> {
  const urls = [`/bestdori-api/${apiPath}`, `https://bestdori.com/api/${apiPath}`];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("text/html")) continue;
      return (await res.json()) as T;
    } catch {
      // try fallback
    }
  }
  return null;
}

export function SongChartDetailModal({
  song,
  locale,
  onClose,
  onPlay,
}: {
  song: SongData | null;
  locale: Locale;
  onClose: () => void;
  onPlay?: (song: SongData) => void;
}) {
  const availableDiffs = useMemo<DiffKey[]>(() => {
    if (!song) return [];
    return DIFF_ORDER.filter((d) => typeof song.difficulty?.[d] === "number");
  }, [song]);

  const [diff, setDiff] = useState<DiffKey>("expert");
  const [detail, setDetail] = useState<BestdoriSongDetail | null>(null);
  const [chart, setChart] = useState<ChartNote[] | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!song) return;
    const preferred: DiffKey =
      typeof song.difficulty?.expert === "number"
        ? "expert"
        : typeof song.difficulty?.special === "number"
          ? "special"
          : availableDiffs[availableDiffs.length - 1] || "hard";
    setDiff(preferred);
    setAutoScroll(false);
    setDetail(null);
    let cancelled = false;
    void fetchBestdoriJson<BestdoriSongDetail>(`songs/${song.id}.json`).then((data) => {
      if (!cancelled && data) setDetail(data);
    });
    return () => {
      cancelled = true;
    };
  }, [song, availableDiffs]);

  useEffect(() => {
    if (!song) return;
    let cancelled = false;
    setLoadingChart(true);
    setChart(null);
    void fetchBestdoriJson<ChartNote[]>(`charts/${song.id}/${diff}.json`).then((data) => {
      if (cancelled) return;
      setChart(Array.isArray(data) ? data : null);
      setLoadingChart(false);
    });
    return () => {
      cancelled = true;
    };
  }, [song, diff]);

  useEffect(() => {
    if (!song) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [song, onClose]);

  const chartStats = useMemo(() => {
    if (!chart || !chart.length) return null;
    let singles = 0;
    let flicks = 0;
    let slides = 0;
    let maxBeat = 16;
    const bpms: number[] = [];
    const buckets = new Array(24).fill(0) as number[];

    for (const item of chart) {
      if (item.type === "BPM" && typeof item.bpm === "number") {
        bpms.push(item.bpm);
      } else if (item.type === "Single" || item.type === "Directional") {
        const b = item.beat ?? 0;
        if (b > maxBeat) maxBeat = b;
        if (item.flick || item.type === "Directional") flicks += 1;
        else singles += 1;
      } else if (item.type === "Long" || item.type === "Slide") {
        const conns = item.connections || [];
        for (const c of conns) {
          if (c.beat > maxBeat) maxBeat = c.beat;
          if (!c.hidden) {
            if (c.flick) flicks += 1;
            else slides += 1;
          }
        }
      }
    }

    for (const item of chart) {
      if (item.type === "Single" || item.type === "Directional") {
        const idx = Math.min(23, Math.floor(((item.beat ?? 0) / Math.max(1, maxBeat)) * 24));
        buckets[idx] += 1;
      } else if (item.type === "Long" || item.type === "Slide") {
        for (const c of item.connections || []) {
          if (c.hidden) continue;
          const idx = Math.min(23, Math.floor((c.beat / Math.max(1, maxBeat)) * 24));
          buckets[idx] += 1;
        }
      }
    }

    const totalNotes = singles + flicks + slides;
    const len = song?.length && song.length > 0 ? song.length : 105;
    const nps = totalNotes / len;
    const minBpm = bpms.length ? Math.min(...bpms) : song?.bpm ?? 0;
    const maxBpm = bpms.length ? Math.max(...bpms) : song?.bpm ?? 0;

    return { singles, flicks, slides, totalNotes, maxBeat, nps, minBpm, maxBpm, buckets };
  }, [chart, song]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !chart || !chartStats) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 540;
    const pxPerBeat = 26;
    const padTop = 32;
    const padBottom = 40;
    const height = Math.min(18000, Math.max(420, Math.ceil(chartStats.maxBeat * pxPerBeat) + padTop + padBottom));
    canvas.width = width;
    canvas.height = height;

    const laneCount = 7;
    const marginX = 56;
    const boardW = width - marginX * 2;
    const laneW = boardW / laneCount;
    const beatToY = (beat: number) => height - padBottom - beat * pxPerBeat;
    const laneToX = (lane: number) => marginX + (lane + 0.5) * laneW;

    // Background
    ctx.fillStyle = "#120e1e";
    ctx.fillRect(0, 0, width, height);

    // Lane dividers
    for (let i = 0; i <= laneCount; i++) {
      const x = marginX + i * laneW;
      ctx.strokeStyle = i === 0 || i === laneCount ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.09)";
      ctx.lineWidth = i === 0 || i === laneCount ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, height - padBottom);
      ctx.stroke();
    }

    // Measure / beat horizontal lines
    for (let b = 0; b <= Math.ceil(chartStats.maxBeat); b += 1) {
      const y = beatToY(b);
      if (y < padTop) break;
      const isMeasure = b % 4 === 0;
      ctx.strokeStyle = isMeasure ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.06)";
      ctx.lineWidth = isMeasure ? 1.2 : 0.8;
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(width - marginX, y);
      ctx.stroke();
      if (isMeasure) {
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.font = "600 10px monospace";
        ctx.textAlign = "right";
        ctx.fillText(`#${b / 4 + 1}`, marginX - 8, y + 3);
      }
    }

    // Pass 1: Long / Slide ribbons
    for (const item of chart) {
      if ((item.type === "Long" || item.type === "Slide") && item.connections && item.connections.length >= 2) {
        const conns = item.connections;
        for (let i = 0; i < conns.length - 1; i++) {
          const a = conns[i];
          const b = conns[i + 1];
          const x1 = laneToX(a.lane);
          const y1 = beatToY(a.beat);
          const x2 = laneToX(b.lane);
          const y2 = beatToY(b.beat);
          ctx.fillStyle = "rgba(34, 197, 94, 0.32)";
          ctx.beginPath();
          ctx.moveTo(x1 - laneW * 0.34, y1);
          ctx.lineTo(x1 + laneW * 0.34, y1);
          ctx.lineTo(x2 + laneW * 0.34, y2);
          ctx.lineTo(x2 - laneW * 0.34, y2);
          ctx.closePath();
          ctx.fill();
        }
        for (const c of conns) {
          if (c.hidden) continue;
          const x = laneToX(c.lane);
          const y = beatToY(c.beat);
          if (c.flick) {
            ctx.fillStyle = "#f43f5e";
            ctx.fillRect(x - laneW * 0.38, y - 5, laneW * 0.76, 10);
          } else {
            ctx.fillStyle = "#4ade80";
            ctx.fillRect(x - laneW * 0.35, y - 4, laneW * 0.7, 8);
          }
        }
      }
    }

    // Pass 2: Single & Flick notes
    for (const item of chart) {
      if ((item.type === "Single" || item.type === "Directional") && item.lane != null && item.beat != null) {
        const x = laneToX(item.lane);
        const y = beatToY(item.beat);
        const isFlick = Boolean(item.flick || item.type === "Directional");
        ctx.fillStyle = isFlick ? "#fb7185" : item.skill ? "#facc15" : "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(x - laneW * 0.38, y - 4.5, laneW * 0.76, 9, 4);
        ctx.fill();
        if (isFlick) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.moveTo(x, y - 10);
          ctx.lineTo(x - 5, y - 4);
          ctx.lineTo(x + 5, y - 4);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Scroll to bottom (beat 0 = start of chart)
    if (scrollWrapRef.current) {
      scrollWrapRef.current.scrollTop = scrollWrapRef.current.scrollHeight;
    }
  }, [chart, chartStats]);

  // Auto-scroll bottom-to-top (like playing the chart)
  useEffect(() => {
    if (!autoScroll) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const el = scrollWrapRef.current;
      if (el) {
        el.scrollTop -= 95 * scrollSpeed * dt;
        if (el.scrollTop <= 0) {
          setAutoScroll(false);
          return;
        }
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll, scrollSpeed]);

  if (!song) return null;

  const band = resolveSongBand(song);
  const eff = getSongEfficiencyMeta(song);
  const title = getSongTitle(song, locale);
  const alt = getSongAltTitle(song, locale);
  const lyricist = getSongCredit(song, "lyricist", locale);
  const composer = getSongCredit(song, "composer", locale);
  const arranger = getSongCredit(song, "arranger", locale);
  const diffIndexMap: Record<DiffKey, string> = { easy: "0", normal: "1", hard: "2", expert: "3", special: "4" };
  const exactNoteCount = chartStats?.totalNotes ?? detail?.notes?.[diffIndexMap[diff]] ?? null;
  const maxBucket = chartStats ? Math.max(1, ...chartStats.buckets) : 1;

  return (
    <div className="chart-preview-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="chart-preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-black/10 shadow-md">
              <SongJacketImage song={song} alt={title} priority />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--brand-pink)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-pink-ink)]">
                  {eff.isCover
                    ? locale === "en"
                      ? "Cover / Tie-up"
                      : locale === "ja"
                        ? "カバー / タイアップ"
                        : "翻唱 / 联动曲"
                    : locale === "en"
                      ? "Original"
                      : locale === "ja"
                        ? "オリジナル"
                        : "乐队原创"}
                </span>
                {band && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                    style={{ background: band.colors.primary }}
                  >
                    {getBandName(band, locale)}
                  </span>
                )}
                <span className="text-xs font-semibold text-[var(--text-muted)]">#{song.id}</span>
              </div>
              <h3 className="mt-1 text-lg font-extrabold text-[var(--text-primary)]">{title}</h3>
              {alt && <p className="text-xs text-[var(--text-muted)]">{alt}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onPlay && (
              <button type="button" className="museum-pill-btn museum-pill-btn--primary" onClick={() => onPlay(song)}>
                ▶ {locale === "en" ? "Play" : locale === "ja" ? "再生" : "试听歌曲"}
              </button>
            )}
            <button type="button" className="museum-pill-btn" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {/* Key Stats & Efficiency */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] p-3 text-center">
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">BPM</div>
            <div className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
              {chartStats && chartStats.minBpm !== chartStats.maxBpm
                ? `${Math.round(chartStats.minBpm)}–${Math.round(chartStats.maxBpm)}`
                : song.bpm
                  ? Math.round(song.bpm)
                  : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] p-3 text-center">
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              {locale === "en" ? "Duration" : locale === "ja" ? "長さ" : "歌曲时长"}
            </div>
            <div className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
              {song.length ? formatSongTime(song.length) : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] p-3 text-center">
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              {locale === "en" ? "Notes" : locale === "ja" ? "ノーツ数" : "物量 (Notes)"}
            </div>
            <div className="mt-0.5 text-base font-extrabold text-[var(--text-primary)]">
              {exactNoteCount ?? "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] p-3 text-center">
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              {locale === "en" ? "PT Efficiency" : locale === "ja" ? "PT効率" : "冲榜 PT 效率"}
            </div>
            <div className="mt-0.5 text-base font-extrabold text-amber-500">
              {eff.ptTier} <span className="text-xs font-bold text-[var(--text-muted)]">({eff.ptIndex})</span>
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] p-3 text-center">
            <div className="text-[11px] font-semibold text-[var(--text-muted)]">
              {locale === "en" ? "Score Meta" : locale === "ja" ? "スコア効率" : "高分效率"}
            </div>
            <div className="mt-0.5 text-base font-extrabold text-pink-500">
              {eff.scoreTier} <span className="text-xs font-bold text-[var(--text-muted)]">({eff.scoreIndex})</span>
            </div>
          </div>
        </div>

        {/* Credits & Lyrics Link */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--glass-border)] bg-[var(--museum-bg)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {lyricist && (
              <span>
                <strong>{locale === "en" ? "Lyricist" : locale === "ja" ? "作詞" : "作词"}:</strong> {lyricist}
              </span>
            )}
            {composer && (
              <span>
                <strong>{locale === "en" ? "Composer" : locale === "ja" ? "作曲" : "作曲"}:</strong> {composer}
              </span>
            )}
            {arranger && (
              <span>
                <strong>{locale === "en" ? "Arranger" : locale === "ja" ? "編曲" : "编曲"}:</strong> {arranger}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`https://bestdori.com/info/songs/${song.id}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[var(--brand-pink-ink)] hover:underline"
            >
              Bestdori ↗
            </a>
            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(`${song.title_jp || title} BanG Dream lyrics`)}`}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[var(--brand-pink-ink)] hover:underline"
            >
              {locale === "en" ? "Lyrics ↗" : locale === "ja" ? "歌詞検索 ↗" : "搜索歌词/原唱 ↗"}
            </a>
          </div>
        </div>

        {/* Difficulty Switcher & Auto-Scroll Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {availableDiffs.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDiff(d);
                  setAutoScroll(false);
                }}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-extrabold uppercase transition",
                  diff === d ? "text-white shadow-sm" : "border border-[var(--glass-border)] text-[var(--text-secondary)]"
                )}
                style={diff === d ? { background: DIFF_COLORS[d] } : undefined}
              >
                {d} {song.difficulty[d]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!chart}
              onClick={() => setAutoScroll((v) => !v)}
              className="museum-pill-btn museum-pill-btn--primary text-xs"
            >
              {autoScroll
                ? locale === "en"
                  ? "❚❚ Pause Scroll"
                  : "❚❚ 暂停滚动"
                : locale === "en"
                  ? "▶ Auto Scroll"
                  : "▶ 自动滚动谱面"}
            </button>
            <select
              value={scrollSpeed}
              onChange={(e) => setScrollSpeed(Number(e.target.value))}
              className="events-filter-bar__select !h-8 !text-xs"
              aria-label="Scroll speed"
            >
              <option value={0.6}>0.6x</option>
              <option value={1}>1.0x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2.0x</option>
            </select>
          </div>
        </div>

        {/* Note density bar */}
        {chartStats && (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
              <span>
                {locale === "en" ? "Note Density Distribution" : locale === "ja" ? "ノーツ密度分布" : "谱面物量密度分布"} (
                {chartStats.nps.toFixed(1)} notes/s)
              </span>
              <span>
                Tap {chartStats.singles} · Flick {chartStats.flicks} · Slide/Long {chartStats.slides}
              </span>
            </div>
            <div className="flex h-8 items-end gap-1 rounded-xl bg-[var(--museum-bg)] p-1.5">
              {chartStats.buckets.map((count, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm"
                  style={{
                    height: `${Math.max(12, Math.round((count / maxBucket) * 100))}%`,
                    background: DIFF_COLORS[diff],
                    opacity: 0.45 + (count / maxBucket) * 0.55,
                  }}
                  title={`${count} notes`}
                />
              ))}
            </div>
          </div>
        )}

        {/* 2D Vertical Chart Canvas */}
        <div ref={scrollWrapRef} className="chart-preview-canvas-wrap">
          {loadingChart ? (
            <div className="flex h-full items-center justify-center text-sm font-semibold text-white/75">
              {locale === "en" ? "Loading Bestdori chart..." : "正在加载 Bestdori 2D 谱面数据..."}
            </div>
          ) : !chart ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-white/70">
              <span>{locale === "en" ? "Chart preview unavailable for this track." : "暂未获取到该难度的 Bestdori 谱面 JSON（可点击上方 Bestdori 链接查看）。"}</span>
            </div>
          ) : (
            <div className="flex justify-center py-2">
              <canvas ref={canvasRef} className="max-w-full" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
