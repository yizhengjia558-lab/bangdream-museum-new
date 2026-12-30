"use client";

import { useEffect, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { FormationPageView } from "@/components/formation/FormationPageView";
import { DegreesGalleryView } from "@/components/degrees/DegreesGalleryView";
import { StampsPageView } from "@/components/stamps/StampsPageView";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

type RankingTab = "formation" | "degrees" | "stamps";

export function RankingHubPageView() {
  const { locale } = useLocale();
  const [tab, setTab] = useState<RankingTab>("formation");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "degrees" || t === "stamps" || t === "formation") {
      setTab(t);
    }
  }, []);

  const switchTab = (next: RankingTab) => {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState({}, "", url.toString());
    }
  };

  return (
    <div className="museum-page ranking-hub-page relative min-h-screen pb-24">
      <BandBackButton color="#ff5a7a" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-4">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Tiering & Ranking Hub" : locale === "ja" ? "ランキング・編成ハブ" : "冲榜中心"}
            subtitle={
              locale === "en"
                ? "All-in-one tiering command center: 5-Member Band Formation, Event Ranking Titles & Badges, and Multi-Live Voice Stamps."
                : locale === "ja"
                  ? "バンド編成・イベントランキング称号図鑑・協力スタンプを一か所に集約。"
                  : "一站式冲榜工具箱：乐队编成（40 组阵容 + Q 版小人）、历代冲榜称号牌子双拼预览、协力语音表情包图鉴。"
            }
          />

          <div className="ranking-hub-tabs" role="tablist" aria-label="冲榜中心">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "formation"}
              className={cn("ranking-hub-tab", tab === "formation" && "is-active")}
              onClick={() => switchTab("formation")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="9" cy="8" r="3" />
                <circle cx="17" cy="9" r="2.5" />
                <path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M15 14.5c2.5.4 5 2 5 4.5" strokeLinecap="round" />
              </svg>
              <span>{locale === "en" ? "Band Formation" : locale === "ja" ? "バンド編成" : "乐队编成"}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "degrees"}
              className={cn("ranking-hub-tab", tab === "degrees" && "is-active")}
              onClick={() => switchTab("degrees")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <rect x="3" y="6" width="18" height="12" rx="3" />
                <path d="M8 12h8M12 9v6" strokeLinecap="round" />
              </svg>
              <span>{locale === "en" ? "Ranking Titles" : locale === "ja" ? "称号牌子" : "称号牌子图鉴"}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === "stamps"}
              className={cn("ranking-hub-tab", tab === "stamps" && "is-active")}
              onClick={() => switchTab("stamps")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5Z" strokeLinejoin="round" />
              </svg>
              <span>{locale === "en" ? "Multi-Live Stamps" : locale === "ja" ? "スタンプ図鑑" : "协力表情包"}</span>
            </button>
          </div>
        </div>
      </section>

      {tab === "formation" ? (
        <div className="ranking-hub-panel ranking-hub-panel--formation">
          <FormationPageView embedded />
        </div>
      ) : tab === "degrees" ? (
        <section className="page-section relative pt-2 pb-20">
          <div className="relative page-container">
            <DegreesGalleryView />
          </div>
        </section>
      ) : (
        <div className="ranking-hub-panel ranking-hub-panel--stamps">
          <StampsPageView embedded />
        </div>
      )}
    </div>
  );
}
