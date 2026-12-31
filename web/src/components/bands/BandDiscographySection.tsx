"use client";

import Link from "next/link";
import { useState } from "react";
import { BAND_DISCOGRAPHY_ARCHIVE } from "@/data/band-discography";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { BandSlug } from "@/lib/themes";
import { cn } from "@/lib/utils";

export function BandDiscographySection({
  bandSlug,
  bandName,
  accentColor,
}: {
  bandSlug: BandSlug;
  bandName: string;
  accentColor: string;
}) {
  const { locale } = useLocale();
  const [tab, setTab] = useState<"discography" | "lives">("discography");
  const archive = BAND_DISCOGRAPHY_ARCHIVE[bandSlug];
  if (!archive) return null;

  return (
    <section className="page-section relative py-12 sm:py-14">
      <div className="relative page-container">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              {locale === "en"
                ? `${bandName} Discography & Live Archive`
                : locale === "ja"
                  ? `${bandName} ディスコグラフィ & ライブセトリ`
                  : `${bandName} 唱片发行 & 现实 Live 歌单`}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {locale === "en"
                ? "Representative CD singles, albums, and iconic real-world concert setlists."
                : "收录代表性单曲/专辑发行时间轴，以及现实 Live 经典歌单档案。"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("discography")}
              className={cn("events-band-pill", tab === "discography" && "is-active")}
              style={{ "--pill-accent": accentColor } as React.CSSProperties}
            >
              💿 {locale === "en" ? "Discography" : locale === "ja" ? "ディスコグラフィ" : "单曲 / 专辑"} ({archive.discography.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("lives")}
              className={cn("events-band-pill", tab === "lives" && "is-active")}
              style={{ "--pill-accent": accentColor } as React.CSSProperties}
            >
              🎤 {locale === "en" ? "Live Setlists" : locale === "ja" ? "ライブセトリ" : "经典 Live 歌单"} ({archive.lives.length})
            </button>
            <a
              href="https://bang-dream.com/discographies"
              target="_blank"
              rel="noreferrer"
              className="museum-pill-btn !py-1.5 !text-xs"
            >
              {locale === "en" ? "Official Catalog ↗" : "官方唱片目录 ↗"}
            </a>
          </div>
        </div>

        {tab === "discography" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {archive.discography.map((rel) => (
              <article
                key={rel.id}
                className="museum-card-panel flex flex-col gap-2.5"
                style={{ borderTop: `3px solid ${accentColor}` }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="rounded-full px-2.5 py-0.5 font-extrabold text-white"
                    style={{ background: accentColor }}
                  >
                    {rel.ordinal}
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-muted)]">{rel.releaseDate}</span>
                </div>
                <h3 className="text-base font-extrabold text-[var(--text-primary)]">{rel.title}</h3>
                <ul className="flex flex-col gap-1 text-xs text-[var(--text-secondary)]">
                  {rel.tracks.map((track, idx) => (
                    <li key={track} className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-[var(--text-muted)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{track}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-2">
                  <Link
                    href={`/music/?band=${bandSlug}`}
                    className="text-xs font-bold hover:underline"
                    style={{ color: accentColor }}
                  >
                    {locale === "en" ? "Listen in Music Library →" : "前往曲库试听与看谱面 →"}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {archive.lives.map((live) => (
              <article
                key={live.id}
                className="museum-card-panel flex flex-col gap-3"
                style={{ borderLeft: `4px solid ${accentColor}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[var(--text-muted)]">{live.date}</span>
                  <span className="rounded-full bg-[var(--museum-bg)] px-3 py-0.5 font-bold text-[var(--text-secondary)]">
                    📍 {live.venue}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-[var(--text-primary)]">{live.title}</h3>
                <div className="rounded-2xl bg-[var(--museum-bg)] p-3.5">
                  <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                    Highlight Setlist
                  </p>
                  <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {live.setlist.map((song, idx) => (
                      <li key={song} className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                        <span
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                          style={{ background: accentColor }}
                        >
                          {idx + 1}
                        </span>
                        <span>{song}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
