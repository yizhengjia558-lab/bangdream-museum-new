"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBestdoriApiProxyUrl, isLive2DProxyAvailable } from "@/lib/live2d-proxy";
import { assetUrl, cn } from "@/lib/utils";

type CutoffPoint = { time: number; ep: number };

type RateEntry = {
  type?: string;
  server: number;
  tier: number;
  rate: number;
};

type SnapshotPayload = {
  generated_at: string;
  rates: RateEntry[];
  cutoffs: Record<string, Array<[number, number]>>;
};

const TIERS_BY_SERVER: Record<"cn" | "jp", number[]> = {
  cn: [100, 500, 1000, 2000, 5000],
  jp: [100, 500, 1000, 2500, 5000, 10000],
};

const SERVER_ID: Record<"cn" | "jp", number> = {
  jp: 0,
  cn: 3,
};

let snapshotCachePromise: Promise<SnapshotPayload | null> | null = null;
let liveApiUnavailable = false;

function loadCutoffSnapshot(): Promise<SnapshotPayload | null> {
  if (!snapshotCachePromise) {
    snapshotCachePromise = fetch(assetUrl("/data/event-cutoffs.json"))
      .then((res) => (res.ok ? (res.json() as Promise<SnapshotPayload>) : null))
      .catch(() => null);
  }
  return snapshotCachePromise;
}

function formatNum(n: number) {
  return Math.round(n).toLocaleString("en-US");
}

function formatDurationMs(ms: number) {
  if (ms <= 0) return "已结束";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}日${h}小时${m}分钟${s}秒`;
  if (h > 0) return `${h}小时${m}分钟${s}秒`;
  return `${m}分钟${s}秒`;
}

function formatRelativeAgo(timestampMs: number, nowMs: number) {
  const diff = Math.max(0, nowMs - timestampMs);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}秒前`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (min < 60) return `${min}分钟${remSec}秒前`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  if (hr < 24) return `${hr}小时${remMin}分钟前`;
  const days = Math.floor(hr / 24);
  return `${days}天${hr % 24}小时前`;
}

/**
 * Compute Tsugu / Bestdori-style tier analytics:
 * - Current hourly velocity (pt/h)
 * - Linear extrapolation to event end
 * - Weighted final prediction using Bestdori historical event rate + empirical curve
 * - Daily increments (in 10k pt) & comparison against yesterday at same elapsed time
 */
function analyzeCutoffs(
  points: CutoffPoint[],
  startMs: number,
  endMs: number,
  eventType: string,
  server: "cn" | "jp",
  tier: number,
  rates: RateEntry[]
) {
  if (!points.length || !Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return null;
  }

  const sorted = [...points].sort((a, b) => a.time - b.time);
  const latest = sorted[sorted.length - 1];
  const durationMs = endMs - startMs;
  const elapsedMs = Math.max(1, Math.min(durationMs, latest.time - startMs));
  const remainingMs = Math.max(0, endMs - latest.time);
  const isFinished = latest.time >= endMs - 60_000;

  // Hourly speed over recent ~1.5h window (fallback to previous point)
  let refPoint = sorted[Math.max(0, sorted.length - 2)];
  const targetLookback = latest.time - 90 * 60 * 1000;
  for (let i = sorted.length - 2; i >= 0; i -= 1) {
    refPoint = sorted[i];
    if (sorted[i].time <= targetLookback) break;
  }
  const dtHours = Math.max(0.05, (latest.time - refPoint.time) / 3600_000);
  const speedPerHour = Math.max(0, (latest.ep - refPoint.ep) / dtHours);

  // Linear extrapolation from latest point using recent velocity
  const remainingHours = remainingMs / 3600_000;
  const linearPred = isFinished ? latest.ep : Math.round(latest.ep + speedPerHour * remainingHours);

  // Bestdori rates.json lookup for (server, eventType, tier)
  const serverNum = SERVER_ID[server];
  const matchedRate =
    rates.find((r) => r.server === serverNum && r.type === eventType && r.tier === tier) ??
    rates.find((r) => r.server === serverNum && r.tier === tier);

  // Bestdori-style pace curve: early rush + mid steady + final-day rush
  // Progress-to-EP fraction model blended with empirical rate
  const progress = Math.max(0.02, Math.min(1, elapsedMs / durationMs));
  const rushWeight = matchedRate?.rate ?? 0.55;
  // Smooth S-shaped end-rush factor (final 15% of event typically accelerates ~1.35x-1.6x)
  const curveFraction = (p: number) => {
    const base = p;
    const endRush = Math.pow(Math.max(0, p - 0.72) / 0.28, 2.1) * 0.14 * Math.min(1.5, Math.max(0.6, rushWeight));
    const norm = 1 + 0.14 * Math.min(1.5, Math.max(0.6, rushWeight));
    return (base + endRush) / norm;
  };

  // Compute historical prediction series (dashed curve in Tsugu screenshot!)
  const predSeries: CutoffPoint[] = [];
  for (const pt of sorted) {
    const p = Math.max(0.03, Math.min(1, (pt.time - startMs) / durationMs));
    const frac = curveFraction(p);
    const est = pt.ep / Math.max(0.04, frac);
    predSeries.push({ time: pt.time, ep: Math.round(est) });
  }

  // Final prediction blends curve estimate with linear trend as event nears completion
  const curveEst = latest.ep / Math.max(0.04, curveFraction(progress));
  const predictedEp = isFinished
    ? latest.ep
    : Math.round(curveEst * (1 - Math.pow(progress, 3) * 0.35) + linearPred * (Math.pow(progress, 3) * 0.35));

  // Extend dashed prediction line to event end
  const predExtended: CutoffPoint[] = [...predSeries];
  if (!isFinished) {
    predExtended.push({ time: endMs, ep: predictedEp });
  }

  // Daily increments (in 万 pt, rounded like Tsugu's "47/53/51/...")
  const DAY_MS = 86400_000;
  const totalDays = Math.max(1, Math.ceil(elapsedMs / DAY_MS));
  const dailyWan: number[] = [];
  const epAtTime = (targetMs: number) => {
    if (targetMs <= startMs) return 0;
    if (targetMs >= latest.time) return latest.ep;
    for (let i = 1; i < sorted.length; i += 1) {
      if (sorted[i].time >= targetMs) {
        const a = sorted[i - 1];
        const b = sorted[i];
        const ratio = (targetMs - a.time) / Math.max(1, b.time - a.time);
        return a.ep + (b.ep - a.ep) * ratio;
      }
    }
    return latest.ep;
  };

  for (let d = 0; d < totalDays; d += 1) {
    const t0 = startMs + d * DAY_MS;
    const t1 = Math.min(latest.time, startMs + (d + 1) * DAY_MS);
    const inc = Math.max(0, epAtTime(t1) - epAtTime(t0));
    dailyWan.push(Math.round(inc / 10000));
  }

  // Compare current day's partial increment vs yesterday at the exact same time-of-day
  let yesterdayCompare: { yesterdayWan: number; pct: number } | null = null;
  if (totalDays >= 2) {
    const currentDayStart = startMs + (totalDays - 1) * DAY_MS;
    const partialElapsed = latest.time - currentDayStart;
    if (partialElapsed >= 30 * 60 * 1000) {
      const todayInc = Math.max(0, latest.ep - epAtTime(currentDayStart));
      const yStart = currentDayStart - DAY_MS;
      const ySameTime = yStart + partialElapsed;
      const yInc = Math.max(0, epAtTime(ySameTime) - epAtTime(yStart));
      if (yInc > 5000) {
        yesterdayCompare = {
          yesterdayWan: Math.round(yInc / 10000),
          pct: Math.round((todayInc / yInc) * 100),
        };
      }
    }
  }

  return {
    sorted,
    predExtended,
    latest,
    speedPerHour,
    linearPred,
    predictedEp,
    dailyWan,
    yesterdayCompare,
    isFinished,
  };
}

export function EventTierTracker({
  eventId,
  eventType,
  server,
  startAt,
  endAt,
  compact = false,
  detailHref,
}: {
  eventId: number;
  eventType: string;
  server: "cn" | "jp";
  startAt: string;
  endAt: string;
  compact?: boolean;
  detailHref?: string;
}) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const isJa = locale === "ja";
  const tiers = TIERS_BY_SERVER[server];
  const [tier, setTier] = useState<number>(() => (server === "cn" ? 500 : 1000));
  const [points, setPoints] = useState<CutoffPoint[]>([]);
  const [rates, setRates] = useState<RateEntry[]>([]);
  const [sourceLabel, setSourceLabel] = useState<"live" | "snapshot" | "none">("none");
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const startMs = useMemo(() => Date.parse(startAt), [startAt]);
  const endMs = useMemo(() => Date.parse(endAt), [endAt]);

  // Reset default tier when server changes
  useEffect(() => {
    setTier((cur) => (TIERS_BY_SERVER[server].includes(cur) ? cur : server === "cn" ? 500 : 1000));
  }, [server]);

  // Live 1s countdown ticker
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const fetchTierData = useCallback(
    async (forceLive = false) => {
      setLoading(true);
      setHoverIdx(null);

      // 1. Load static snapshot first (instant, works offline/on GitHub Pages)
      const snap = await loadCutoffSnapshot();
      let snapPoints: CutoffPoint[] = [];
      if (snap) {
        if (snap.rates?.length) setRates(snap.rates);
        const key = `${server}:${eventId}:${tier}`;
        const raw = snap.cutoffs?.[key];
        if (Array.isArray(raw) && raw.length > 0) {
          snapPoints = raw.map(([t, ep]) => ({ time: t, ep }));
          setPoints(snapPoints);
          setSourceLabel("snapshot");
        }
      }

      // 2. Try live Bestdori Tracker API via CORS proxy (dev :3002 / Cloudflare Worker / Pages Function)
      if (!liveApiUnavailable && isLive2DProxyAvailable()) {
        const apiUrl = getBestdoriApiProxyUrl(
          `tracker/data?server=${SERVER_ID[server]}&event=${eventId}&tier=${tier}`
        );
        if (apiUrl) {
          try {
            const res = await fetch(apiUrl, { cache: forceLive ? "no-store" : "default" });
            if (res.ok) {
              const data = (await res.json()) as { result?: boolean; cutoffs?: CutoffPoint[] };
              if (data?.result && Array.isArray(data.cutoffs) && data.cutoffs.length > 0) {
                setPoints(data.cutoffs);
                setSourceLabel("live");
                setLoading(false);
                return;
              }
            } else if (res.status === 404 && !res.headers.get("X-Bestdori-Proxy")) {
              liveApiUnavailable = true;
            }
          } catch {
            /* fall back to snapshot */
          }
        }
      }

      if (snapPoints.length === 0) {
        setPoints([]);
        setSourceLabel("none");
      }
      setLoading(false);
    },
    [eventId, server, tier]
  );

  useEffect(() => {
    void fetchTierData(false);
  }, [fetchTierData]);

  const stats = useMemo(
    () => analyzeCutoffs(points, startMs, endMs, eventType, server, tier, rates),
    [points, startMs, endMs, eventType, server, tier, rates]
  );

  // SVG Chart Geometry
  const chart = useMemo(() => {
    if (!stats || stats.sorted.length < 2) return null;
    const W = compact ? 540 : 760;
    const H = compact ? 132 : 260;
    const padL = compact ? 62 : 72;
    const padR = 14;
    const padT = compact ? 12 : 18;
    const padB = compact ? 24 : 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxEp = Math.max(
      ...stats.sorted.map((p) => p.ep),
      ...stats.predExtended.map((p) => p.ep),
      100_000
    );
    const yMax = Math.ceil((maxEp * 1.08) / 100_000) * 100_000;
    const spanT = Math.max(1, endMs - startMs);

    const xOf = (t: number) => padL + Math.max(0, Math.min(1, (t - startMs) / spanT)) * plotW;
    const yOf = (ep: number) => padT + plotH - Math.max(0, Math.min(1, ep / yMax)) * plotH;

    const actualCoords = stats.sorted.map((p) => ({ ...p, x: xOf(p.time), y: yOf(p.ep) }));
    const actualPath = actualCoords
      .map((p, idx) => `${idx === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(" ");
    const areaPath = `${actualPath} L${actualCoords[actualCoords.length - 1].x.toFixed(1)},${(
      padT + plotH
    ).toFixed(1)} L${actualCoords[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

    const predPath = stats.predExtended
      .map((p, idx) => `${idx === 0 ? "M" : "L"}${xOf(p.time).toFixed(1)},${yOf(p.ep).toFixed(1)}`)
      .join(" ");

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      y: padT + plotH * (1 - f),
      label: formatNum(yMax * f),
    }));

    const totalDays = Math.max(1, Math.round(spanT / 86400_000));
    const xTicks = Array.from({ length: totalDays + 1 }, (_, d) => {
      const t = Math.min(endMs, startMs + d * 86400_000);
      return { x: xOf(t), label: d === 0 ? "开榜" : `D${d}` };
    });

    return { W, H, padL, padR, padT, padB, plotW, plotH, actualCoords, actualPath, areaPath, predPath, yTicks, xTicks };
  }, [stats, startMs, endMs]);

  const remainingMs = Math.max(0, endMs - nowMs);
  const notStarted = nowMs < startMs;
  const bestdoriTrackerUrl = `https://bestdori.com/tool/eventtracker/${server}/t${tier}/${eventId}`;

  const serverLabel =
    server === "cn"
      ? isEn
        ? "CN"
        : isJa
          ? "簡体字版"
          : "国服"
      : isEn
        ? "JP"
        : isJa
          ? "日本版"
          : "日服";

  return (
    <div className={cn("event-tracker", compact && "event-tracker--compact")}>
      <div className="event-tracker__head">
        <div>
          <div className="event-tracker__kicker">
            <span className="event-tracker__pill">
              {isEn ? "Tier Prediction" : isJa ? "ボーダー予測" : "冲榜预测线"}
            </span>
            <span className="event-tracker__source">
              Bestdori / Tsugu ·{" "}
              {sourceLabel === "live"
                ? isEn
                  ? "Live"
                  : isJa
                    ? "リアルタイム"
                    : "实时同步"
                : sourceLabel === "snapshot"
                  ? isEn
                    ? "Snapshot"
                    : isJa
                      ? "スナップショット"
                      : "快照数据"
                  : isEn
                    ? "No data"
                    : "暂无数据"}
            </span>
          </div>
          <h2 className="event-tracker__title">
            {isEn
              ? `${serverLabel} T${tier} Cutoff & Forecast`
              : isJa
                ? `${serverLabel} T${tier} ボーダー推移・予測`
                : `${serverLabel} T${tier} 档线走势与预测`}
          </h2>
        </div>

        <div className="event-tracker__actions">
          <div className="event-tracker__tiers" role="tablist" aria-label="冲榜档位选择">
            {tiers.map((tVal) => (
              <button
                key={tVal}
                type="button"
                role="tab"
                aria-selected={tier === tVal}
                className={cn("event-tracker__tier-btn", tier === tVal && "is-active")}
                onClick={() => setTier(tVal)}
              >
                T{tVal}
              </button>
            ))}
          </div>
          {!compact ? (
            <>
              <button
                type="button"
                className="event-tracker__refresh-btn"
                onClick={() => void fetchTierData(true)}
                disabled={loading}
              >
                {loading ? (isEn ? "Loading…" : "加载中…") : isEn ? "Refresh" : "刷新"}
              </button>
              <a
                href={bestdoriTrackerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="event-tracker__ext-link"
              >
                Bestdori ↗
              </a>
            </>
          ) : detailHref ? (
            <Link href={detailHref} prefetch={false} className="event-tracker__ext-link">
              {isEn ? "Full chart →" : isJa ? "詳細 →" : "完整走势 →"}
            </Link>
          ) : null}
        </div>
      </div>

      {loading && !stats ? (
        <div className="event-tracker__empty">
          {isEn ? `Loading T${tier} cutoff forecast…` : `正在拉取 T${tier} 档线预测数据…`}
        </div>
      ) : !stats ? (
        <div className="event-tracker__empty">
          <p>
            {notStarted
              ? isEn
                ? "Event has not started yet. Cutoff tracking begins once the event opens."
                : "活动尚未开始，开榜后将自动展示冲榜分数线与预测走势。"
              : isEn
                ? `No T${tier} tracker data cached yet for ${serverLabel} Event #${eventId}.`
                : `暂未收录该活动（${serverLabel} ID: ${eventId}）的 T${tier} 档线数据，可前往 Bestdori 查看或部署 Worker 实时拉取。`}
          </p>
        </div>
      ) : (
        <>
          {/* Tsugu-style metrics grid (4 key metrics in compact mode, full 6 in detail mode) */}
          <div className={cn("event-tracker__metrics", compact && "event-tracker__metrics--compact")}>
            <div className="event-tracker__metric event-tracker__metric--highlight">
              <span className="event-tracker__metric-label">
                {isEn ? "Predicted" : isJa ? "予測線" : "预测线"}
              </span>
              <strong className="event-tracker__metric-value">{formatNum(stats.predictedEp)}</strong>
            </div>
            <div className="event-tracker__metric">
              <span className="event-tracker__metric-label">
                {isEn ? "Current Speed" : isJa ? "時速" : "当前时速"}
              </span>
              <strong className="event-tracker__metric-value">
                {formatNum(stats.speedPerHour)} <small>pt/h</small>
              </strong>
            </div>
            <div className="event-tracker__metric">
              <span className="event-tracker__metric-label">
                {isEn ? "Latest Cutoff" : isJa ? "最新ボーダー" : "最新分数线"}
              </span>
              <strong className="event-tracker__metric-value">{formatNum(stats.latest.ep)}</strong>
            </div>
            {!compact ? (
              <>
                <div className="event-tracker__metric">
                  <span className="event-tracker__metric-label">
                    {isEn ? "Updated" : isJa ? "更新" : "更新时间"}
                  </span>
                  <strong className="event-tracker__metric-value">
                    {formatRelativeAgo(stats.latest.time, nowMs)}
                  </strong>
                </div>
                <div className="event-tracker__metric">
                  <span className="event-tracker__metric-label">
                    {isEn ? "Time Left" : isJa ? "残り時間" : "活动剩余时间"}
                  </span>
                  <strong className="event-tracker__metric-value">
                    {notStarted ? (isEn ? "Upcoming" : "尚未开始") : formatDurationMs(remainingMs)}
                  </strong>
                </div>
              </>
            ) : null}
            <div className="event-tracker__metric">
              <span className="event-tracker__metric-label">
                {isEn ? "Linear Est." : isJa ? "線形予測" : "线性外推"}
              </span>
              <strong className="event-tracker__metric-value">{formatNum(stats.linearPred)}</strong>
            </div>
          </div>

          {/* Daily increments bar (shown in full mode) */}
          {!compact && stats.dailyWan.length > 0 ? (
            <div className="event-tracker__daily">
              <span className="event-tracker__metric-label">日增速（万 pt）</span>
              <div className="event-tracker__daily-body">
                <strong>{stats.dailyWan.join(" / ")}</strong>
                {stats.yesterdayCompare ? (
                  <span
                    className={cn(
                      "event-tracker__daily-cmp",
                      stats.yesterdayCompare.pct >= 100 ? "is-up" : "is-down"
                    )}
                  >
                    昨天同时刻日增 {stats.yesterdayCompare.yesterdayWan} 万 · 现在是昨天的{" "}
                    {stats.yesterdayCompare.pct}% {stats.yesterdayCompare.pct >= 100 ? "↑" : "↓"}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Tsugu-style SVG Line Chart (Solid Actual + Area + Dashed Prediction) */}
          {chart ? (
            <div className="event-tracker__chart-wrap">
              <div className="event-tracker__legend">
                <span>
                  <i className="event-tracker__swatch event-tracker__swatch--actual" /> T{tier} 实际分数线
                </span>
                <span>
                  <i className="event-tracker__swatch event-tracker__swatch--pred" /> 预测走势线
                </span>
                {hoverIdx != null && chart.actualCoords[hoverIdx] ? (
                  <span className="event-tracker__hover-readout">
                    {new Date(chart.actualCoords[hoverIdx].time).toLocaleString("zh-CN", {
                      month: "numeric",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    · <strong>{formatNum(chart.actualCoords[hoverIdx].ep)} pt</strong>
                  </span>
                ) : null}
              </div>

              <svg
                viewBox={`0 0 ${chart.W} ${chart.H}`}
                className="event-tracker__svg"
                role="img"
                aria-label={`T${tier} 冲榜预测折线图`}
                onMouseLeave={() => setHoverIdx(null)}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * chart.W;
                  let best = 0;
                  let bestDist = Infinity;
                  chart.actualCoords.forEach((pt, idx) => {
                    const d = Math.abs(pt.x - relX);
                    if (d < bestDist) {
                      bestDist = d;
                      best = idx;
                    }
                  });
                  setHoverIdx(best);
                }}
              >
                <defs>
                  <linearGradient id={`trackerFill-${eventId}-${tier}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff3b72" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#ff3b72" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {chart.yTicks.map((tick, idx) => (
                  <g key={idx}>
                    <line
                      x1={chart.padL}
                      x2={chart.W - chart.padR}
                      y1={tick.y}
                      y2={tick.y}
                      className="event-tracker__grid"
                    />
                    <text x={chart.padL - 8} y={tick.y + 4} textAnchor="end" className="event-tracker__axis">
                      {tick.label}
                    </text>
                  </g>
                ))}

                {chart.xTicks.map((tick, idx) => (
                  <text
                    key={idx}
                    x={tick.x}
                    y={chart.H - 10}
                    textAnchor="middle"
                    className="event-tracker__axis"
                  >
                    {tick.label}
                  </text>
                ))}

                <path d={chart.areaPath} fill={`url(#trackerFill-${eventId}-${tier})`} />
                <path
                  d={chart.predPath}
                  fill="none"
                  stroke="#ff5c8a"
                  strokeWidth="2.2"
                  strokeDasharray="6 5"
                  opacity="0.88"
                />
                <path
                  d={chart.actualPath}
                  fill="none"
                  stroke="#ff3b72"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {hoverIdx != null && chart.actualCoords[hoverIdx] ? (
                  <g>
                    <line
                      x1={chart.actualCoords[hoverIdx].x}
                      x2={chart.actualCoords[hoverIdx].x}
                      y1={chart.padT}
                      y2={chart.padT + chart.plotH}
                      stroke="rgba(255,255,255,0.35)"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={chart.actualCoords[hoverIdx].x}
                      cy={chart.actualCoords[hoverIdx].y}
                      r="5"
                      fill="#ff3b72"
                      stroke="#fff"
                      strokeWidth="2"
                    />
                  </g>
                ) : null}
              </svg>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
