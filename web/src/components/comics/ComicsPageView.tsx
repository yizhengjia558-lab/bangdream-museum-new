"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCharacterSummaries } from "@/lib/data";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import { BAND_THEMES, getBandBySlug } from "@/lib/themes";
import { getBestdoriAssetProxyUrl, hasSameOriginAssetProxy } from "@/lib/live2d-proxy";
import { assetUrl, cn } from "@/lib/utils";

interface ComicEntry {
  id: number;
  bundle: string;
  type: "4koma" | "1koma";
  title: { zh: string; ja: string; en: string };
  subTitle: { zh: string; ja: string; en: string };
  characterIds: number[];
  bandSlugs: string[];
  servers: { cn: boolean; tw: boolean; jp: boolean; en: boolean; kr?: boolean };
}

type ComicServer = "cn" | "tw" | "jp" | "en" | "kr";

function resolveComicAssetUrl(relPath: string): string {
  if (hasSameOriginAssetProxy()) {
    const proxied = getBestdoriAssetProxyUrl(relPath);
    if (proxied) return proxied;
  }
  return `https://bestdori.com/assets/${relPath}`;
}

function getComicCandidates(comic: ComicEntry, server: "cn" | "jp"): string[] {
  const folder = comic.type === "4koma" ? "comic_fourframe" : "comic_singleframe";
  const order: ComicServer[] =
    server === "cn" ? ["cn", "tw", "jp", "en", "kr"] : ["jp", "cn", "tw", "en", "kr"];
  const urls: string[] = [];
  for (const srv of order) {
    if (comic.servers[srv]) {
      urls.push(resolveComicAssetUrl(`${srv}/comic/${folder}/${comic.bundle}_rip/${comic.bundle}.png`));
    }
  }
  return urls;
}

function getComicImgUrl(comic: ComicEntry, server: "cn" | "jp", viaProxy = false): string {
  const raw = getComicCandidates(comic, server)[0] || "";
  if (!raw) return "";
  if (raw.startsWith("/")) return raw;
  return viaProxy ? `https://images.weserv.nl/?url=${encodeURIComponent(raw.replace(/^https?:\/\//, ""))}` : raw;
}

function handleComicFallback(e: React.SyntheticEvent<HTMLImageElement>, candidates: string[]) {
  const img = e.currentTarget;
  const idx = Number(img.dataset.fbIdx || "0") + 1;
  if (idx < candidates.length) {
    img.dataset.fbIdx = String(idx);
    img.src = candidates[idx];
  } else if (idx === candidates.length && candidates[0]?.startsWith("http")) {
    img.dataset.fbIdx = String(idx);
    img.src = `https://images.weserv.nl/?url=${encodeURIComponent(candidates[0].replace(/^https?:\/\//, ""))}`;
  }
}

export function ComicsPageView() {
  const { locale } = useLocale();
  const [comics, setComics] = useState<ComicEntry[] | null>(null);
  const [comicType, setComicType] = useState<"all" | "4koma" | "1koma">("all");
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [bandSlug, setBandSlug] = useState<string>("all");
  const [charId, setCharId] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(24);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [downloading, setDownloading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const members = useMemo(() => getCharacterSummaries(), []);
  const memberById = useMemo(() => {
    const m = new Map<number, (typeof members)[number]>();
    for (const ch of members) {
      const n = Number(ch.id);
      if (Number.isFinite(n)) m.set(n, ch);
    }
    return m;
  }, [members]);

  useEffect(() => {
    let cancelled = false;
    fetch(assetUrl("/data/comics.json"))
      .then((r) => r.json())
      .then((data: ComicEntry[]) => {
        if (!cancelled) setComics(data);
      })
      .catch(() => {
        if (!cancelled) setComics([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    if (!comics) return { all: 0, k4: 0, k1: 0 };
    let k4 = 0;
    let k1 = 0;
    for (const c of comics) {
      if (c.type === "4koma") k4 += 1;
      else k1 += 1;
    }
    return { all: comics.length, k4, k1 };
  }, [comics]);

  const bandMembers = useMemo(() => {
    if (bandSlug === "all") return [];
    const band = getBandBySlug(bandSlug);
    if (!band) return [];
    return members.filter((m) => m.band_folder === band.folder || m.band === band.name);
  }, [bandSlug, members]);

  const filtered = useMemo(() => {
    if (!comics) return [];
    const q = query.trim().toLowerCase();
    return comics.filter((c) => {
      if (comicType !== "all" && c.type !== comicType) return false;
      if (bandSlug !== "all" && !c.bandSlugs.includes(bandSlug)) return false;
      if (charId !== "all" && !c.characterIds.includes(charId)) return false;
      if (q) {
        const charNames = c.characterIds
          .map((id) => memberById.get(id))
          .filter(Boolean)
          .map((ch) => `${ch!.name_cn} ${ch!.name_jp} ${ch!.name_en}`)
          .join(" ");
        const hay = `${c.id} ${c.title.zh} ${c.title.ja} ${c.title.en} ${c.subTitle.zh} ${charNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [comics, comicType, bandSlug, charId, query, memberById]);

  useEffect(() => {
    setVisible(24);
  }, [comicType, bandSlug, charId, query, server]);

  const activeComic = activeIndex !== null ? filtered[activeIndex] ?? null : null;

  const goPrev = useCallback(() => {
    setActiveIndex((idx) => (idx === null ? null : idx > 0 ? idx - 1 : filtered.length - 1));
  }, [filtered.length]);

  const goNext = useCallback(() => {
    setActiveIndex((idx) => (idx === null ? null : idx < filtered.length - 1 ? idx + 1 : 0));
  }, [filtered.length]);

  const zoomIn = useCallback(() => setZoom((z) => Math.min(240, z + 20)), []);
  const zoomOut = useCallback(() => setZoom((z) => Math.max(50, z - 20)), []);
  const zoomReset = useCallback(() => setZoom(100), []);

  useEffect(() => {
    if (activeIndex !== null) {
      setZoom(100);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
        scrollRef.current.scrollLeft = 0;
      }
    }
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "+" || e.key === "=") zoomIn();
      else if (e.key === "-") zoomOut();
      else if (e.key === "0") zoomReset();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, goPrev, goNext, zoomIn, zoomOut, zoomReset]);

  const localizeComicTitle = (c: ComicEntry) =>
    locale === "ja" ? c.title.ja || c.title.zh : locale === "en" ? c.title.en || c.title.zh : c.title.zh || c.title.ja;

  const handleSaveComic = async (comic: ComicEntry) => {
    const proxyUrl = getComicImgUrl(comic, server, true);
    const directUrl = getComicImgUrl(comic, server, false);
    setDownloading(true);
    try {
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bangdream-${comic.type}-${comic.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(directUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  const shown = filtered.slice(0, visible);

  return (
    <>
      <BandBackButton color="#8b5cf6" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-28">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Official 4-Koma & Loading Art" : locale === "ja" ? "公式4コマ＆1コマ画廊" : "官方四格漫画 & 一格加载图"}
            subtitle={
              locale === "en"
                ? "Browse 620+ official Girls Band Party! loading screen comics and 4-koma strips with keyboard-friendly reader."
                : locale === "ja"
                  ? "ガルパのローディング1コマ＆公式4コマ漫画をキャラ別に検索・閲覧。"
                  : "收录邦邦手游经典加载界面的一格插画与官方四格漫画，支持按出场角色筛选、中/日版切换与左右翻页阅读。"
            }
          />

          <GlassPanel className="stamps-toolbar mb-6 p-5 sm:p-6">
            <div className="stamps-toolbar__top">
              <div className="comics-type-tabs" role="tablist" aria-label="Comic format">
                <button
                  type="button"
                  role="tab"
                  aria-selected={comicType === "all"}
                  className={cn("comics-type-btn", comicType === "all" && "is-active")}
                  onClick={() => setComicType("all")}
                >
                  {locale === "en" ? "All" : locale === "ja" ? "すべて" : "全部"} ({counts.all})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={comicType === "4koma"}
                  className={cn("comics-type-btn", comicType === "4koma" && "is-active")}
                  onClick={() => setComicType("4koma")}
                >
                  {locale === "en" ? "4-Koma" : locale === "ja" ? "4コマ漫画" : "四格漫画"} ({counts.k4})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={comicType === "1koma"}
                  className={cn("comics-type-btn", comicType === "1koma" && "is-active")}
                  onClick={() => setComicType("1koma")}
                >
                  {locale === "en" ? "1-Koma Loading" : locale === "ja" ? "1コマ" : "一格加载图"} ({counts.k1})
                </button>
              </div>

              <div className="stamps-server-toggle" role="tablist" aria-label="Comic language">
                <button
                  type="button"
                  role="tab"
                  aria-selected={server === "cn"}
                  className={cn("stamps-server-btn", server === "cn" && "is-active")}
                  onClick={() => setServer("cn")}
                >
                  {locale === "en" ? "CN Localized" : locale === "ja" ? "中国語版" : "国服中文版"}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={server === "jp"}
                  className={cn("stamps-server-btn", server === "jp" && "is-active")}
                  onClick={() => setServer("jp")}
                >
                  {locale === "en" ? "JP Original" : locale === "ja" ? "日本版" : "日服原版"}
                </button>
              </div>
            </div>

            <div className="stamps-search-wrap mt-3">
              <input
                type="search"
                className="stamps-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  locale === "en"
                    ? "Search comic title or character..."
                    : locale === "ja"
                      ? "タイトルや登場キャラで検索..."
                      : "搜索漫画标题或出场角色（如：香澄、有咲、吐槽、周年）..."
                }
              />
            </div>

            <div className="stamps-chip-row mt-3">
              <button
                type="button"
                className={cn("music-page__chip", bandSlug === "all" && "music-page__chip--active")}
                onClick={() => {
                  setBandSlug("all");
                  setCharId("all");
                }}
              >
                {locale === "en" ? "All Bands" : locale === "ja" ? "全バンド" : "全部乐队"}
              </button>
              {BAND_THEMES.map((band) => (
                <button
                  key={band.slug}
                  type="button"
                  className={cn("music-page__chip", bandSlug === band.slug && "music-page__chip--active")}
                  style={bandSlug === band.slug ? { borderColor: band.colors.primary } : undefined}
                  onClick={() => {
                    setBandSlug(band.slug);
                    setCharId("all");
                  }}
                >
                  <span className="favorites-band-dot" style={{ background: band.colors.primary }} aria-hidden />
                  {getBandName(band, locale)}
                </button>
              ))}
            </div>

            {bandMembers.length > 0 ? (
              <div className="stamps-chip-row stamps-chip-row--sub">
                <button
                  type="button"
                  className={cn("stamps-char-pill", charId === "all" && "is-active")}
                  onClick={() => setCharId("all")}
                >
                  {locale === "en" ? "All Members" : locale === "ja" ? "全員" : "全员"}
                </button>
                {bandMembers.map((m) => {
                  const idNum = Number(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={cn("stamps-char-pill", charId === idNum && "is-active")}
                      onClick={() => setCharId(idNum)}
                    >
                      {getCharacterName(m, locale)}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <p className="stamps-count-meta">
              {locale === "en"
                ? `Showing ${shown.length} of ${filtered.length} comics`
                : locale === "ja"
                  ? `${filtered.length} 話中 ${shown.length} 話を表示`
                  : `共找到 ${filtered.length} 篇漫画 · 点击任意卡片可全屏翻页阅读`}
            </p>
          </GlassPanel>

          {!comics ? (
            <GlassPanel className="p-12 text-center">
              <div className="cute-loader" aria-hidden><span /><span /><span /></div>
            </GlassPanel>
          ) : shown.length === 0 ? (
            <GlassPanel className="p-12 text-center">
              <p className="text-[var(--text-secondary)]">
                {locale === "en" ? "No matching comics found." : locale === "ja" ? "該当する漫画がありません。" : "没有找到符合条件的漫画。"}
              </p>
            </GlassPanel>
          ) : (
            <>
              <ul className="comics-grid">
                {shown.map((comic, idx) => {
                  const primaryBand = comic.bandSlugs[0] ? getBandBySlug(comic.bandSlugs[0]) : undefined;
                  const title = localizeComicTitle(comic);
                  const candidates = getComicCandidates(comic, server);
                  return (
                    <li
                      key={`${comic.id}-${server}`}
                      className="comic-card"
                      style={{ ["--comic-accent" as string]: primaryBand?.colors.primary ?? "#8b5cf6" }}
                    >
                      <button
                        type="button"
                        className="comic-card__btn"
                        onClick={() => setActiveIndex(idx)}
                      >
                        <div className={cn("comic-card__thumb", comic.type === "4koma" && "is-4koma")}>
                          <span className={cn("comic-card__badge", comic.type === "4koma" ? "is-4koma" : "is-1koma")}>
                            {comic.type === "4koma" ? "四格漫画" : "一格加载图"}
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={candidates[0] || ""}
                            alt={title}
                            loading="lazy"
                            decoding="async"
                            className="comic-card__img"
                            onError={(e) => handleComicFallback(e, candidates)}
                          />
                        </div>
                        <div className="comic-card__body">
                          <h3 className="comic-card__title">{title}</h3>
                          <div className="comic-card__chars">
                            {comic.characterIds.slice(0, 4).map((cid) => {
                              const ch = memberById.get(cid);
                              if (!ch) return null;
                              return (
                                <span key={cid} className="comic-card__char-tag">
                                  {getCharacterName(ch, locale)}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {visible < filtered.length ? (
                <div className="mt-10 flex justify-center">
                  <GlassButton variant="ghost" onClick={() => setVisible((v) => v + 24)}>
                    {locale === "en"
                      ? `Load More (${filtered.length - visible} left)`
                      : locale === "ja"
                        ? `もっと読む（残り ${filtered.length - visible} 話）`
                        : `加载更多漫画（剩余 ${filtered.length - visible} 篇）`}
                  </GlassButton>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      {activeComic && activeIndex !== null ? (
        <div
          className="comic-reader-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveIndex(null)}
        >
          <div className="comic-reader" onClick={(e) => e.stopPropagation()}>
            <header className="comic-reader__head">
              <div className="comic-reader__title-wrap">
                <span className={cn("comic-card__badge", activeComic.type === "4koma" ? "is-4koma" : "is-1koma")}>
                  {activeComic.type === "4koma" ? "四格漫画" : "一格加载图"}
                </span>
                <h3>{localizeComicTitle(activeComic)}</h3>
                <span className="comic-reader__pos">
                  {activeIndex + 1} / {filtered.length}
                </span>
              </div>
              <div className="comic-reader__actions">
                <div className="comic-reader__zoom" role="group" aria-label="Zoom controls">
                  <button
                    type="button"
                    className="comic-reader__zoom-btn"
                    onClick={zoomOut}
                    disabled={zoom <= 50}
                    title="缩小 (-)"
                    aria-label="Zoom out"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="comic-reader__zoom-val"
                    onClick={zoomReset}
                    title="重置为 100% (0)"
                  >
                    {zoom}%
                  </button>
                  <button
                    type="button"
                    className="comic-reader__zoom-btn"
                    onClick={zoomIn}
                    disabled={zoom >= 240}
                    title="放大 (+)"
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="stamp-modal__btn"
                  onClick={() => setServer((s) => (s === "cn" ? "jp" : "cn"))}
                >
                  {server === "cn" ? "切日版" : "切国服版"}
                </button>
                <button
                  type="button"
                  className="stamp-modal__btn stamp-modal__btn--primary"
                  disabled={downloading}
                  onClick={() => void handleSaveComic(activeComic)}
                >
                  {downloading ? "保存中..." : "保存原图"}
                </button>
                <button
                  type="button"
                  className="comic-reader__close"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
            </header>

            <div className="comic-reader__stage">
              <button
                type="button"
                className="comic-reader__nav comic-reader__nav--prev"
                onClick={goPrev}
                aria-label="Previous comic"
              >
                ‹
              </button>
              <div
                ref={scrollRef}
                className="comic-reader__scroll"
                onWheel={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    if (e.deltaY < 0) zoomIn();
                    else zoomOut();
                  }
                }}
              >
                <div
                  className={cn(
                    "comic-reader__canvas",
                    activeComic.type === "4koma" ? "is-4koma" : "is-1koma"
                  )}
                  style={{
                    width: `${Math.round((activeComic.type === "4koma" ? 560 : 760) * (zoom / 100))}px`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    key={`${activeComic.id}-${server}`}
                    src={getComicImgUrl(activeComic, server, false)}
                    alt={localizeComicTitle(activeComic)}
                    className={cn("comic-reader__img", zoom > 100 ? "is-zoomed" : "is-default")}
                    onClick={() => setZoom((z) => (z >= 140 ? 100 : 150))}
                    title={zoom >= 140 ? "点击恢复 100%" : "点击放大至 150%"}
                    onError={(e) => handleComicFallback(e, getComicCandidates(activeComic, server))}
                  />
                </div>
              </div>
              <button
                type="button"
                className="comic-reader__nav comic-reader__nav--next"
                onClick={goNext}
                aria-label="Next comic"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
