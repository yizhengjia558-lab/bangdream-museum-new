"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import {
  fetchVisitorStats,
  isDetailedStats,
  isVisitorAnalyticsEnabled,
  type VisitorStatsDetailed,
  type VisitorStatsPublic,
} from "@/lib/analytics";
import { fetchCommunityPublicStats, isCommunityEnabled } from "@/lib/community-api";

const TOKEN_STORAGE_KEY = "bd-stats-admin-token";

export function StatsDashboard() {
  const { t, locale } = useLocale();
  const enabled = isVisitorAnalyticsEnabled();
  const communityEnabled = isCommunityEnabled();
  const [stats, setStats] = useState<VisitorStatsPublic | VisitorStatsDetailed | null>(null);
  const [communityDays, setCommunityDays] = useState<Array<{ date: string; count: number }>>([]);
  const [users, setUsers] = useState<number | null>(null);
  const [loading, setLoading] = useState(enabled || communityEnabled);
  const [error, setError] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const [token, setToken] = useState("");
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let saved = "";
    try {
      saved = sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? "";
    } catch {
      /* ignore restricted storage */
    }
    const raf = window.requestAnimationFrame(() => {
      setToken(saved);
      setTokenInput(saved);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!communityEnabled) return;
    let cancelled = false;
    fetchCommunityPublicStats().then((result) => {
      if (cancelled) return;
      if (!result) {
        if (!enabled) {
          setLoading(false);
          setError(true);
        }
        return;
      }
      setUsers(result.users);
      if (result.days?.length) {
        setCommunityDays(result.days);
      }
      // When visitor analytics Worker is missing, still show views from community API.
      if (!enabled) {
        setStats({
          total: result.views,
          today: result.todayViews,
          updatedAt: result.updatedAt,
        });
        setError(false);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [communityEnabled, enabled]);

  const loadStats = useCallback(async (adminToken?: string) => {
    if (!enabled) return;

    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError(false);
    const result = await fetchVisitorStats(adminToken || undefined);
    if (reqId !== reqIdRef.current) return;
    setLoading(false);

    if (!result) {
      setError(true);
      return;
    }

    setStats(result);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const raf = window.requestAnimationFrame(() => {
      void loadStats(token);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [enabled, loadStats, token]);

  const maxDayCount = useMemo(() => {
    if (!stats || !isDetailedStats(stats) || !stats.days.length) return 1;
    return Math.max(...stats.days.map((day) => day.count), 1);
  }, [stats]);

  const applyToken = () => {
    const trimmed = tokenInput.trim();
    try {
      if (trimmed) sessionStorage.setItem(TOKEN_STORAGE_KEY, trimmed);
      else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      /* ignore restricted storage */
    }
    if (trimmed === token) {
      void loadStats(trimmed);
    } else {
      setToken(trimmed);
    }
  };

  if (!enabled && !communityEnabled) {
    return (
      <section className="page-section relative pt-28 pb-20">
        <div className="relative page-container max-w-3xl">
          <SectionHeading title={t("analytics.title")} subtitle={t("analytics.disabledHint")} />
          <GlassPanel className="p-8 text-center">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{t("analytics.setupSteps")}</p>
          </GlassPanel>
        </div>
      </section>
    );
  }

  if (!enabled && communityEnabled) {
    return (
      <section className="page-section relative pt-28 pb-20">
        <div className="pointer-events-none absolute inset-0 bloom-layer opacity-40" aria-hidden />
        <div className="relative page-container max-w-4xl">
          <SectionHeading title={t("analytics.title")} subtitle={t("analytics.subtitle")} />
          {loading ? (
            <GlassPanel className="stats-panel p-10 text-center">
              <p className="text-sm text-[var(--text-secondary)]">{t("analytics.loading")}</p>
            </GlassPanel>
          ) : error || !stats ? (
            <GlassPanel className="stats-panel p-10 text-center">
              <p className="text-sm text-[var(--text-secondary)]">{t("analytics.loadError")}</p>
            </GlassPanel>
          ) : (
            <>
              <div className="stats-summary-grid">
                <GlassPanel className="stats-metric p-6 sm:p-8">
                  <p className="stats-metric-label">{t("analytics.totalVisitors")}</p>
                  <p className="stats-metric-value">{stats.total.toLocaleString()}</p>
                </GlassPanel>
                <GlassPanel className="stats-metric p-6 sm:p-8">
                  <p className="stats-metric-label">{t("analytics.todayVisitors")}</p>
                  <p className="stats-metric-value">{stats.today.toLocaleString()}</p>
                </GlassPanel>
                {users !== null && (
                  <GlassPanel className="stats-metric p-6 sm:p-8">
                    <p className="stats-metric-label">{t("analytics.registeredUsers")}</p>
                    <p className="stats-metric-value">{users.toLocaleString()}</p>
                  </GlassPanel>
                )}
              </div>

              <GlassPanel className="stats-panel mt-8 p-6 sm:p-8">
                <div className="stats-daily-head">
                  <div>
                    <h3 className="stats-panel-title">
                      {locale === "en" ? "Last 30 Days Daily Visits" : locale === "ja" ? "過去30日間の日別アクセス" : "近 30 天每日浏览趋势"}
                    </h3>
                    <p className="stats-panel-desc">
                      {communityDays.length > 0
                        ? locale === "en"
                          ? `30-day total: ${communityDays.reduce((a, b) => a + b.count, 0).toLocaleString()} visits`
                          : locale === "ja"
                            ? `30日間合計：${communityDays.reduce((a, b) => a + b.count, 0).toLocaleString()} 回`
                            : `近 30 天累计 ${communityDays.reduce((a, b) => a + b.count, 0).toLocaleString()} 次浏览 · 单日峰值 ${Math.max(...communityDays.map((d) => d.count), 0).toLocaleString()} 次`
                        : locale === "en"
                          ? "Deploy the updated community-worker (`npx wrangler deploy`) to enable full 30-day daily breakdown."
                          : locale === "ja"
                            ? "community-worker を再デプロイすると30日間の日別グラフが表示されます。"
                            : "云端 Worker 暂未开启每日明细输出（在 web/community-worker 执行一次 npx wrangler deploy 即可自动显示完整 30 天柱状图）。"}
                    </p>
                  </div>
                </div>

                {communityDays.length > 0 ? (
                  <div className="stats-daily-chart" role="list" aria-label="Daily visits">
                    {(() => {
                      const peak = Math.max(...communityDays.map((d) => d.count), 1);
                      return communityDays.map((day) => {
                        const pct = Math.max(6, Math.round((day.count / peak) * 100));
                        return (
                          <div
                            key={day.date}
                            className="stats-daily-bar-col"
                            role="listitem"
                            title={`${day.date}: ${day.count} 次`}
                          >
                            <span className="stats-daily-bar-val">{day.count}</span>
                            <div className="stats-daily-bar-track">
                              <div className="stats-daily-bar-fill" style={{ height: `${pct}%` }} />
                            </div>
                            <span className="stats-daily-bar-date">{day.date.slice(5)}</span>
                          </div>
                        );
                      });
                    })()}
                  </div>
                ) : null}
              </GlassPanel>
            </>
          )}
          <div className="mt-10 text-center">
            <Link href="/" className="stats-back-link">
              ← {t("nav.home")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section relative pt-28 pb-20">
      <div className="pointer-events-none absolute inset-0 bloom-layer opacity-40" aria-hidden />
      <div className="relative page-container max-w-4xl">
        <SectionHeading title={t("analytics.title")} subtitle={t("analytics.subtitle")} />

        {loading ? (
          <GlassPanel className="stats-panel p-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">{t("analytics.loading")}</p>
          </GlassPanel>
        ) : error || !stats ? (
          <GlassPanel className="stats-panel p-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">{t("analytics.loadError")}</p>
          </GlassPanel>
        ) : (
          <>
            <div className="stats-summary-grid">
              <GlassPanel className="stats-metric p-6 sm:p-8">
                <p className="stats-metric-label">{t("analytics.totalVisitors")}</p>
                <p className="stats-metric-value">{stats.total.toLocaleString()}</p>
              </GlassPanel>
              <GlassPanel className="stats-metric p-6 sm:p-8">
                <p className="stats-metric-label">{t("analytics.todayVisitors")}</p>
                <p className="stats-metric-value">{(stats.today ?? 0).toLocaleString()}</p>
              </GlassPanel>
              {users !== null && (
                <GlassPanel className="stats-metric p-6 sm:p-8">
                  <p className="stats-metric-label">{t("analytics.registeredUsers")}</p>
                  <p className="stats-metric-value">{users.toLocaleString()}</p>
                </GlassPanel>
              )}
            </div>

            <GlassPanel className="stats-panel mt-8 p-6 sm:p-8">
              <h3 className="stats-panel-title">{t("analytics.adminUnlock")}</h3>
              <p className="stats-panel-desc">{t("analytics.adminHint")}</p>
              <div className="stats-token-row">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(event) => setTokenInput(event.target.value)}
                  placeholder={t("analytics.tokenPlaceholder")}
                  className="stats-token-input"
                  autoComplete="off"
                />
                <button type="button" className="stats-token-btn" onClick={applyToken}>
                  {t("analytics.tokenApply")}
                </button>
              </div>
            </GlassPanel>

            {isDetailedStats(stats) ? (
              <>
                <GlassPanel className="stats-panel mt-8 p-6 sm:p-8">
                  <h3 className="stats-panel-title">{t("analytics.recentDays")}</h3>
                  <ul className="stats-bar-chart">
                    {stats.days.map((day) => (
                      <li key={day.date} className="stats-bar-row">
                        <span className="stats-bar-date">{day.date.slice(5)}</span>
                        <div className="stats-bar-track">
                          <div
                            className="stats-bar-fill"
                            style={{ width: `${Math.max(6, (day.count / maxDayCount) * 100)}%` }}
                          />
                        </div>
                        <span className="stats-bar-count">{day.count}</span>
                      </li>
                    ))}
                  </ul>
                </GlassPanel>

                <GlassPanel className="stats-panel mt-8 p-6 sm:p-8">
                  <h3 className="stats-panel-title">{t("analytics.topPages")}</h3>
                  <ul className="stats-path-list">
                    {stats.topPaths.map((entry) => (
                      <li key={entry.path} className="stats-path-item">
                        <span className="stats-path-name">{entry.path}</span>
                        <span className="stats-path-count">{entry.count.toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                </GlassPanel>
              </>
            ) : null}

            {stats.updatedAt ? (
              <p className="stats-updated mt-6 text-center text-[11px] text-[var(--text-muted)]">
                {t("analytics.updatedAt").replace("{time}", new Date(stats.updatedAt).toLocaleString())}
              </p>
            ) : null}
          </>
        )}

        <div className="mt-10 text-center">
          <Link href="/" className="stats-back-link">
            ← {t("nav.home")}
          </Link>
        </div>
      </div>
    </section>
  );
}
