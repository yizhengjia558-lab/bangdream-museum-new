"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { SongJacketImage } from "@/components/music/SongJacketImage";
import { useMusicPlayer } from "@/components/music/MusicPlayerProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { SongData } from "@/lib/data-types";
import { getBandName } from "@/lib/i18n/display";
import {
  formatSongTime,
  getSongAltTitle,
  getSongCredit,
  getSongTitle,
  resolveSongBand,
} from "@/lib/songs";
import { cn } from "@/lib/utils";

function getSongOriginTag(
  tag: string | undefined,
  locale: string
): { label: string; kind: "original" | "cover" | "extra" } {
  if (tag === "anime") {
    return {
      label: locale === "en" ? "Cover" : locale === "ja" ? "カバー" : "翻唱",
      kind: "cover",
    };
  }
  if (tag === "tie_up") {
    return {
      label: "EXTRA",
      kind: "extra",
    };
  }
  return {
    label: locale === "en" ? "Original" : locale === "ja" ? "オリジナル" : "原创",
    kind: "original",
  };
}

export function GbpSongCarousel({
  songs,
  fallbackAccent,
}: {
  songs: SongData[];
  fallbackAccent: string;
}) {
  const { locale, t } = useLocale();
  const { current, playing, playSong, isSongFavorite, toggleSongFavorite } = useMusicPlayer();
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const stageMainRef = useRef<HTMLDivElement | null>(null);
  const railActiveRef = useRef<HTMLButtonElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchAxisRef = useRef<"x" | "y" | null>(null);
  const wheelLockRef = useRef<number>(0);

  // Sync index when filtered songs change
  useEffect(() => {
    if (songs.length === 0) return;
    if (current) {
      const playingIdx = songs.findIndex((s) => s.id === current.id);
      if (playingIdx >= 0) {
        setActiveIndex(playingIdx);
        return;
      }
    }
    setActiveIndex((idx) => (idx >= songs.length ? 0 : idx));
  }, [songs, current]);

  const safeIndex = songs.length ? Math.min(activeIndex, songs.length - 1) : 0;
  const activeSong = songs[safeIndex] ?? null;

  const stepBy = useCallback(
    (delta: number) => {
      if (songs.length <= 1) return;
      setActiveIndex((idx) => (idx + delta + songs.length) % songs.length);
    },
    [songs.length]
  );

  // Native non-passive wheel listener: locks outer page scroll while smoothly gliding songs
  useEffect(() => {
    const el = stageMainRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      if (now - wheelLockRef.current < 150) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) >= 8) {
        wheelLockRef.current = now;
        stepBy(delta > 0 ? 1 : -1);
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [stepBy]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepBy(-1);
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepBy(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepBy]);

  useEffect(() => {
    railActiveRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [safeIndex]);

  // 7-slot coverflow (-3..+3) keyed strictly by song.id so CSS transitions smoothly glide cards!
  const coverflowSlots = useMemo(() => {
    if (!songs.length) return [];
    const offsets =
      songs.length >= 7
        ? [-3, -2, -1, 0, 1, 2, 3]
        : songs.length >= 5
          ? [-2, -1, 0, 1, 2]
          : songs.length >= 3
            ? [-1, 0, 1]
            : [0];
    const seen = new Set<number>();
    const out: Array<{ offset: number; idx: number; song: SongData }> = [];
    for (const offset of offsets) {
      const idx = (safeIndex + offset + songs.length) % songs.length;
      const song = songs[idx];
      if (seen.has(song.id)) continue;
      seen.add(song.id);
      out.push({ offset, idx, song });
    }
    return out;
  }, [songs, safeIndex]);

  const railWindow = useMemo(() => {
    const total = songs.length;
    if (total <= 60) return songs.map((song, idx) => ({ song, idx }));
    const half = 25;
    let start = Math.max(0, safeIndex - half);
    const end = Math.min(total, start + 50);
    if (end - start < 50) start = Math.max(0, end - 50);
    return songs.slice(start, end).map((song, i) => ({ song, idx: start + i }));
  }, [songs, safeIndex]);

  if (!activeSong) return null;

  const band = resolveSongBand(activeSong);
  const accent = band?.colors.primary ?? fallbackAccent;
  const title = getSongTitle(activeSong, locale);
  const alt = getSongAltTitle(activeSong, locale);
  const composer = getSongCredit(activeSong, "composer", locale);
  const lyricist = getSongCredit(activeSong, "lyricist", locale);
  const originTag = getSongOriginTag(activeSong.tag, locale);
  const year = activeSong.published_at ? new Date(activeSong.published_at).getUTCFullYear() : null;
  const isCurrent = current?.id === activeSong.id;
  const isPlaying = isCurrent && playing;
  const liked = isSongFavorite(activeSong.id);

  return (
    <div
      className="gbp-song-stage"
      style={{ ["--song-accent" as string]: accent } as CSSProperties}
    >
      {/* Left / Main: GBP Coverflow Wheel + Active Track Info (Lenis & wheel scroll locked here) */}
      <div
        ref={stageMainRef}
        data-lenis-prevent
        className="gbp-song-stage__main"
      >
        <div
          className={cn("gbp-coverflow", isDragging && "is-dragging")}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (!touch) return;
            touchStartXRef.current = touch.clientX;
            touchStartYRef.current = touch.clientY;
            touchAxisRef.current = null;
            setIsDragging(true);
            setDragX(0);
          }}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            const sx = touchStartXRef.current;
            const sy = touchStartYRef.current;
            if (!touch || sx == null || sy == null) return;
            const dx = touch.clientX - sx;
            const dy = touch.clientY - sy;
            if (!touchAxisRef.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
              touchAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
            }
            if (touchAxisRef.current === "x") {
              setDragX(Math.max(-130, Math.min(130, dx * 0.65)));
            }
          }}
          onTouchEnd={() => {
            const dx = dragX;
            touchStartXRef.current = null;
            touchStartYRef.current = null;
            touchAxisRef.current = null;
            setIsDragging(false);
            setDragX(0);
            if (Math.abs(dx) > 28) {
              stepBy(dx < 0 ? 1 : -1);
            }
          }}
          onTouchCancel={() => {
            touchStartXRef.current = null;
            touchStartYRef.current = null;
            touchAxisRef.current = null;
            setIsDragging(false);
            setDragX(0);
          }}
        >
          <button
            type="button"
            className="gbp-coverflow__arrow gbp-coverflow__arrow--prev"
            onClick={() => stepBy(-1)}
            aria-label="上一首"
          >
            ‹
          </button>

          <div
            className="gbp-coverflow__track"
            style={{ ["--drag-x" as string]: `${dragX}px` } as CSSProperties}
          >
            {coverflowSlots.map(({ offset, idx, song }) => {
              const slotBand = resolveSongBand(song);
              const slotTitle = getSongTitle(song, locale);
              const isCenter = offset === 0;
              return (
                <button
                  key={song.id}
                  type="button"
                  className={cn(
                    "gbp-coverflow__card",
                    isCenter && "is-center",
                    isCenter && isPlaying && "is-playing"
                  )}
                  data-offset={offset}
                  style={{
                    ["--slot-color" as string]: slotBand?.colors.primary ?? accent,
                  }}
                  onClick={() => {
                    if (isCenter) {
                      playSong(song, songs);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={slotTitle}
                >
                  <div className="gbp-coverflow__art">
                    <SongJacketImage song={song} alt={slotTitle} priority={Math.abs(offset) <= 1} />
                    {isCenter ? (
                      <span className="gbp-coverflow__play-ring" aria-hidden>
                        {isPlaying ? "❚❚" : "▶"}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="gbp-coverflow__arrow gbp-coverflow__arrow--next"
            onClick={() => stepBy(1)}
            aria-label="下一首"
          >
            ›
          </button>
        </div>

        {/* Focused Song Info Card */}
        <div className="gbp-song-info">
          <div className="gbp-song-info__badges">
            {band ? (
              <span className="gbp-song-info__band" style={{ background: accent }}>
                {getBandName(band, locale)}
              </span>
            ) : null}
            <span className={cn("gbp-song-rail__tag", `is-${originTag.kind}`)}>
              {originTag.label}
            </span>
            {year ? <span className="gbp-song-info__pill">{year}</span> : null}
            {activeSong.bpm ? (
              <span className="gbp-song-info__pill">{Math.round(activeSong.bpm)} BPM</span>
            ) : null}
            {activeSong.length ? (
              <span className="gbp-song-info__pill">{formatSongTime(activeSong.length)}</span>
            ) : null}
            <span className="gbp-song-info__counter">
              {safeIndex + 1} / {songs.length}
            </span>
          </div>

          <h2 className="gbp-song-info__title">{title}</h2>
          {alt ? <p className="gbp-song-info__alt">{alt}</p> : null}
          {composer || lyricist ? (
            <p className="gbp-song-info__credits">
              {[composer ? `作曲 ${composer}` : null, lyricist ? `作词 ${lyricist}` : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}

          <div className="gbp-song-info__actions">
            <button
              type="button"
              className={cn("gbp-song-play-btn", isPlaying && "is-playing")}
              onClick={() => playSong(activeSong, songs)}
            >
              <span>{isPlaying ? "❚❚ 暂停试听" : "▶ 试听本曲"}</span>
            </button>
            <button
              type="button"
              className={cn("gbp-song-fav-btn", liked && "is-active")}
              onClick={() => toggleSongFavorite(activeSong.id)}
              aria-pressed={liked}
            >
              {liked ? "♥ 已收藏" : "♡ 收藏歌曲"}
            </button>
          </div>
          <p className="gbp-song-info__hint">
            在此区域滚轮或左右滑动可丝滑切歌（不触发整页滚动），点击中间封面直接试听
          </p>
        </div>
      </div>

      {/* Right / Bottom: GBP Song Selection Ribbon List (Title + Band + Original/Cover, Lenis isolated) */}
      <div
        data-lenis-prevent
        className="gbp-song-rail"
        role="listbox"
        aria-label={t("music.title")}
      >
        {railWindow.map(({ song, idx }) => {
          const itemBand = resolveSongBand(song);
          const itemColor = itemBand?.colors.primary ?? fallbackAccent;
          const itemTitle = getSongTitle(song, locale);
          const itemTag = getSongOriginTag(song.tag, locale);
          const isSelected = idx === safeIndex;
          const isItemPlaying = current?.id === song.id && playing;
          return (
            <button
              key={song.id}
              ref={isSelected ? railActiveRef : undefined}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={cn("gbp-song-rail__item", isSelected && "is-selected")}
              style={{ ["--item-color" as string]: itemColor }}
              onClick={() => {
                if (isSelected) {
                  playSong(song, songs);
                } else {
                  setActiveIndex(idx);
                }
              }}
            >
              <span className="gbp-song-rail__bar" aria-hidden />
              <span className="gbp-song-rail__text">
                <strong>{itemTitle}</strong>
                <span className="gbp-song-rail__sub">
                  <span className="gbp-song-rail__band">
                    {itemBand ? getBandName(itemBand, locale) : `#${song.id}`}
                  </span>
                  <span className={cn("gbp-song-rail__tag", `is-${itemTag.kind}`)}>
                    {itemTag.label}
                  </span>
                </span>
              </span>
              {isItemPlaying ? (
                <span className="gbp-song-rail__eq" aria-hidden>
                  <i /><i /><i />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
