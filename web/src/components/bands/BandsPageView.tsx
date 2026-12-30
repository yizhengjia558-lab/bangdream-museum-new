"use client";

import { useState } from "react";
import { MAIN_BAND_THEMES, OTHER_BAND_THEMES } from "@/lib/themes";
import { BandCard } from "@/components/bands/BandCard";
import { BandBackButton } from "@/components/bands/BandBackButton";
import {
  BandChronicleTimeline,
  type ChronicleEventItem,
} from "@/components/bands/BandChronicleTimeline";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function BandsPageView({
  chronicleEvents = [],
}: {
  chronicleEvents?: ChronicleEventItem[];
}) {
  const { t, locale } = useLocale();
  const [view, setView] = useState<"bands" | "chronicle">("bands");

  return (
    <>
      <BandBackButton color="#e9435e" fallbackHref="/" />
      <div className="relative page-container pb-24 pt-28">
        <header className="mb-10 text-center">
          <p className="type-eyebrow">{t("bands.archive")}</p>
          <h1 className="type-section-name mt-4">
            {view === "chronicle"
              ? locale === "en"
                ? "Band Event Chronicle"
                : locale === "ja"
                  ? "バンド活動年表"
                  : "乐队历代活动时间轴"
              : t("bands.allBands")}
          </h1>

          <div className="bands-mode-switch mt-6" role="tablist" aria-label="Bands view">
            <button
              type="button"
              role="tab"
              aria-selected={view === "bands"}
              className={cn("bands-mode-btn", view === "bands" && "is-active")}
              onClick={() => setView("bands")}
            >
              {locale === "en" ? "All Bands" : locale === "ja" ? "全バンド一覧" : "全部乐队"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "chronicle"}
              className={cn("bands-mode-btn", view === "chronicle" && "is-active")}
              onClick={() => setView("chronicle")}
            >
              {locale === "en" ? "Event Timeline" : locale === "ja" ? "イベント年表" : "历代活动时间轴"} ({chronicleEvents.length})
            </button>
          </div>
        </header>

        {view === "chronicle" ? (
          <BandChronicleTimeline events={chronicleEvents} />
        ) : (
          <>
            <ul className="band-card-grid">
              {MAIN_BAND_THEMES.map((band, i) => (
                <BandCard key={band.slug} band={band} index={i} />
              ))}
            </ul>

            <header className="mb-12 mt-20 text-center sm:mt-24">
              <p className="type-eyebrow">{t("bands.otherArchive")}</p>
              <h2 className="type-section-name mt-4">{t("bands.otherBands")}</h2>
              <p className="hero-tagline mx-auto mt-4 max-w-lg">{t("bands.otherTagline")}</p>
            </header>

            <ul className="band-card-grid">
              {OTHER_BAND_THEMES.map((band, i) => (
                <BandCard key={band.slug} band={band} index={MAIN_BAND_THEMES.length + i} />
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
