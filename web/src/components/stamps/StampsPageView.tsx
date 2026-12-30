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

type StampCategory = "standard" | "cn_ranking" | "special";
type StampFilterTab = "all" | "voice" | StampCategory;

interface StampEntry {
  id: number;
  cn: string | null;
  tw?: string | null;
  jp: string | null;
  en: string | null;
  kr?: string | null;
  customPath?: string;
  characterId: number | null;
  bandSlug: string | null;
  category?: StampCategory;
  voice?: {
    cn?: string;
    jp?: string;
    tw?: string;
    en?: string;
    custom?: string;
  };
}

type AssetServer = "cn" | "tw" | "jp" | "en" | "kr";

function resolveBestdoriAssetUrl(relPath: string): string {
  if (hasSameOriginAssetProxy()) {
    const proxied = getBestdoriAssetProxyUrl(relPath);
    if (proxied) return proxied;
  }
  return `https://bestdori.com/assets/${relPath}`;
}

function getStampCandidates(stamp: StampEntry, server: "cn" | "jp"): string[] {
  if (stamp.customPath) {
    return [resolveBestdoriAssetUrl(stamp.customPath)];
  }
  const order: AssetServer[] =
    server === "cn" ? ["cn", "tw", "jp", "en", "kr"] : ["jp", "cn", "tw", "en", "kr"];
  const urls: string[] = [];
  for (const srv of order) {
    const file = stamp[srv];
    if (file) {
      urls.push(resolveBestdoriAssetUrl(`${srv}/stamp/01_rip/${file}.png`));
    }
  }
  return urls;
}

function getStampVoiceUrl(stamp: StampEntry, server: "cn" | "jp"): string | null {
  if (!stamp.voice) return null;
  if (stamp.voice.custom) {
    return resolveBestdoriAssetUrl(stamp.voice.custom);
  }
  if (server === "cn" && stamp.voice.cn) {
    return resolveBestdoriAssetUrl(`cn/sound/voice_stamp_rip/${stamp.voice.cn}`);
  }
  if (server === "jp" && stamp.voice.jp) {
    return resolveBestdoriAssetUrl(`jp/sound/voice_stamp_rip/${stamp.voice.jp}`);
  }
  if (stamp.voice.cn) {
    return resolveBestdoriAssetUrl(`cn/sound/voice_stamp_rip/${stamp.voice.cn}`);
  }
  if (stamp.voice.jp) {
    return resolveBestdoriAssetUrl(`jp/sound/voice_stamp_rip/${stamp.voice.jp}`);
  }
  if (stamp.voice.tw) {
    return resolveBestdoriAssetUrl(`tw/sound/voice_stamp_rip/${stamp.voice.tw}`);
  }
  if (stamp.voice.en) {
    return resolveBestdoriAssetUrl(`en/sound/voice_stamp_rip/${stamp.voice.en}`);
  }
  return null;
}

function getStampImgUrl(stamp: StampEntry, server: "cn" | "jp", viaProxy = false): string {
  const candidates = getStampCandidates(stamp, server);
  const raw = candidates[0] || "";
  if (!raw) return "";
  if (raw.startsWith("/")) return raw;
  return viaProxy ? `https://images.weserv.nl/?url=${encodeURIComponent(raw.replace(/^https?:\/\//, ""))}` : raw;
}

function handleImgFallback(e: React.SyntheticEvent<HTMLImageElement>, candidates: string[]) {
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

export function StampsPageView({ embedded = false }: { embedded?: boolean } = {}) {
  const { locale } = useLocale();
  const [stamps, setStamps] = useState<StampEntry[] | null>(null);
  const [category, setCategory] = useState<StampFilterTab>("all");
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [bandSlug, setBandSlug] = useState<string>("all");
  const [charId, setCharId] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(48);
  const [activeStamp, setActiveStamp] = useState<StampEntry | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
    fetch(assetUrl("/data/stamps.json"))
      .then((r) => r.json())
      .then((data: StampEntry[]) => {
        if (!cancelled) setStamps(data);
      })
      .catch(() => {
        if (!cancelled) setStamps([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2400);
  }, []);

  const handlePlayVoice = useCallback(
    (stamp: StampEntry, e?: React.MouseEvent) => {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      const url = getStampVoiceUrl(stamp, server);
      if (!url) return;

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (playingId === stamp.id) {
        setPlayingId(null);
        return;
      }

      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingId(stamp.id);
      audio.onended = () => {
        setPlayingId((cur) => (cur === stamp.id ? null : cur));
      };
      audio.onerror = () => {
        setPlayingId((cur) => (cur === stamp.id ? null : cur));
        flashToast(
          locale === "en" ? "Voice failed to load" : locale === "ja" ? "音声の再生に失敗しました" : "语音加载失败，请稍后重试"
        );
      };
      void audio.play().catch(() => {
        setPlayingId((cur) => (cur === stamp.id ? null : cur));
      });
    },
    [server, playingId, flashToast, locale]
  );

  const catCounts = useMemo(() => {
    const c = { all: 0, voice: 0, standard: 0, cn_ranking: 0, special: 0 };
    if (!stamps) return c;
    c.all = stamps.length;
    for (const s of stamps) {
      if (s.voice) c.voice += 1;
      const cat = s.category || "standard";
      c[cat] += 1;
    }
    return c;
  }, [stamps]);

  const categoryPool = useMemo(() => {
    if (!stamps) return [];
    if (category === "all") return stamps;
    if (category === "voice") return stamps.filter((s) => Boolean(s.voice));
    return stamps.filter((s) => (s.category || "standard") === category);
  }, [stamps, category]);

  const bandCounts = useMemo(() => {
    const map = new Map<string, number>();
    let other = 0;
    for (const s of categoryPool) {
      if (s.bandSlug) {
        map.set(s.bandSlug, (map.get(s.bandSlug) || 0) + 1);
      } else {
        other += 1;
      }
    }
    return { map, other };
  }, [categoryPool]);

  const availableBands = useMemo(
    () => BAND_THEMES.filter((b) => (bandCounts.map.get(b.slug) || 0) > 0),
    [bandCounts]
  );

  const effectiveBandSlug =
    bandSlug === "all" ||
    (bandSlug === "other" && bandCounts.other > 0) ||
    (bandCounts.map.get(bandSlug) || 0) > 0
      ? bandSlug
      : "all";

  const bandMembers = useMemo(() => {
    if (effectiveBandSlug === "all" || effectiveBandSlug === "other") return [];
    const band = getBandBySlug(effectiveBandSlug);
    if (!band) return [];
    return members.filter((m) => m.band_folder === band.folder || m.band === band.name);
  }, [effectiveBandSlug, members]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categoryPool.filter((s) => {
      if (effectiveBandSlug === "other" && s.bandSlug !== null) return false;
      if (effectiveBandSlug !== "all" && effectiveBandSlug !== "other" && s.bandSlug !== effectiveBandSlug) {
        return false;
      }
      if (charId !== "all" && s.characterId !== charId) return false;
      if (q) {
        const ch = s.characterId ? memberById.get(s.characterId) : undefined;
        const hay = `${s.id} ${s.cn || ""} ${s.jp || ""} ${s.en || ""} ${ch?.name_cn || ""} ${ch?.name_jp || ""} ${ch?.name_en || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryPool, effectiveBandSlug, charId, query, memberById]);

  useEffect(() => {
    setVisible(48);
  }, [category, effectiveBandSlug, charId, query, server]);

  const handleDownload = async (stamp: StampEntry) => {
    const proxyUrl = getStampImgUrl(stamp, server, true);
    const directUrl = getStampImgUrl(stamp, server, false);
    if (!proxyUrl) return;
    setDownloadingId(stamp.id);
    try {
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error("fetch failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const ch = stamp.characterId ? memberById.get(stamp.characterId) : undefined;
      a.download = `bangdream-stamp-${ch?.name_en?.replace(/\s+/g, "-") || "cn-special"}-${stamp.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      flashToast(
        locale === "en" ? "Saved PNG!" : locale === "ja" ? "PNGを保存しました！" : "已保存高清表情包 PNG！"
      );
    } catch {
      window.open(directUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingId(null);
    }
  };

  const shown = filtered.slice(0, visible);

  return (
    <>
      {!embedded ? <BandBackButton color="#ff5a7a" fallbackHref="/" /> : null}

      <section className={cn("page-section relative", embedded ? "pt-2 pb-20" : "pt-28 pb-28")}>
        <div className="relative page-container">
          {!embedded ? (
            <SectionHeading
              title={locale === "en" ? "Multi-Live Stamp Gallery" : locale === "ja" ? "協力ライブ スタンプ図鑑" : "协力表情包图鉴"}
              subtitle={
                locale === "en"
                  ? "Official Girls Band Party! stamps including playable Voice Stamps, CN ranking-reward chibi stickers, and collab specials."
                  : locale === "ja"
                    ? "音声付きスタンプ・国服ランキング限定ちびキャラ・通常・コラボ特別版を収録。"
                    : "收录邦邦手游全部协力表情包，含 160+ 可在线试听的语音表情、192 个国服冲榜 / Q版限定贴纸及常规/联动表情，支持一键保存 PNG。"
              }
            />
          ) : null}

          <GlassPanel className="stamps-toolbar mb-6 p-5 sm:p-6">
            <div className="stamps-toolbar__top">
              <div className="comics-type-tabs" role="tablist" aria-label="Stamp category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "all"}
                  className={cn("comics-type-btn", category === "all" && "is-active")}
                  onClick={() => {
                    setCategory("all");
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "All" : locale === "ja" ? "すべて" : "全部"} ({catCounts.all})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "voice"}
                  className={cn("comics-type-btn", category === "voice" && "is-active")}
                  onClick={() => {
                    setCategory("voice");
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "Voice Stamps" : locale === "ja" ? "音声付き" : "语音表情"} ({catCounts.voice})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "cn_ranking"}
                  className={cn("comics-type-btn", category === "cn_ranking" && "is-active")}
                  onClick={() => {
                    setCategory("cn_ranking");
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "CN Ranking / Chibi" : locale === "ja" ? "国服限定ちび" : "国服冲榜 / Q版限定"} ({catCounts.cn_ranking})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "standard"}
                  className={cn("comics-type-btn", category === "standard" && "is-active")}
                  onClick={() => {
                    setCategory("standard");
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "Standard" : locale === "ja" ? "通常スタンプ" : "常规角色表情"} ({catCounts.standard})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "special"}
                  className={cn("comics-type-btn", category === "special" && "is-active")}
                  onClick={() => {
                    setCategory("special");
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "Special / Collab" : locale === "ja" ? "特別・コラボ" : "特别版 / 联动"} ({catCounts.special})
                </button>
              </div>

              <div className="stamps-server-toggle" role="tablist" aria-label="Stamp language">
                <button
                  type="button"
                  role="tab"
                  aria-selected={server === "cn"}
                  className={cn("stamps-server-btn", server === "cn" && "is-active")}
                  onClick={() => setServer("cn")}
                >
                  {locale === "en" ? "CN Text" : locale === "ja" ? "簡体字版" : "国服中文版"}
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
                    ? "Search by character name or stamp ID..."
                    : locale === "ja"
                      ? "キャラ名やIDで検索..."
                      : "搜索角色名或表情包编号（如：香澄、友希那、美咲、爱音）..."
                }
              />
            </div>

            {availableBands.length > 0 ? (
              <div className="stamps-chip-row">
                <button
                  type="button"
                  className={cn("music-page__chip", effectiveBandSlug === "all" && "music-page__chip--active")}
                  onClick={() => {
                    setBandSlug("all");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "All Bands" : locale === "ja" ? "すべて" : "全部乐队"} ({categoryPool.length})
                </button>
                {availableBands.map((band) => {
                  const cnt = bandCounts.map.get(band.slug) || 0;
                  return (
                    <button
                      key={band.slug}
                      type="button"
                      className={cn("music-page__chip", effectiveBandSlug === band.slug && "music-page__chip--active")}
                      style={effectiveBandSlug === band.slug ? { borderColor: band.colors.primary } : undefined}
                      onClick={() => {
                        setBandSlug(band.slug);
                        setCharId("all");
                      }}
                    >
                      <span className="favorites-band-dot" style={{ background: band.colors.primary }} aria-hidden />
                      {getBandName(band, locale)} ({cnt})
                    </button>
                  );
                })}
                {bandCounts.other > 0 ? (
                  <button
                    type="button"
                    className={cn("music-page__chip", effectiveBandSlug === "other" && "music-page__chip--active")}
                    onClick={() => {
                      setBandSlug("other");
                      setCharId("all");
                    }}
                  >
                    {category === "voice"
                      ? locale === "en"
                        ? "CN Chibi Voice"
                        : locale === "ja"
                          ? "国服ちび音声"
                          : "国服Q版语音"
                      : locale === "en"
                        ? "CN Exclusive / Group"
                        : locale === "ja"
                          ? "国服限定・その他"
                          : "国服限定 / 全员"}{" "}
                    ({bandCounts.other})
                  </button>
                ) : null}
              </div>
            ) : null}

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
                ? `Showing ${shown.length} of ${filtered.length} stamps`
                : locale === "ja"
                  ? `${filtered.length} 件中 ${shown.length} 件を表示`
                  : `共找到 ${filtered.length} 个表情包 · 当前展示 ${shown.length} 个${category === "cn_ranking" ? "（国服冲榜/B站限定共 192 个，含 35 个带语音表情）" : ""}`}
            </p>
          </GlassPanel>

          {toast ? <div className="stamps-toast" role="status">{toast}</div> : null}

          {!stamps ? (
            <GlassPanel className="p-12 text-center">
              <div className="cute-loader" aria-hidden><span /><span /><span /></div>
            </GlassPanel>
          ) : shown.length === 0 ? (
            <GlassPanel className="p-12 text-center">
              <p className="text-[var(--text-secondary)]">
                {locale === "en" ? "No matching stamps found." : locale === "ja" ? "該当するスタンプが見つかりません。" : "没有找到符合条件的表情包。"}
              </p>
            </GlassPanel>
          ) : (
            <>
              <ul className="stamps-grid">
                {shown.map((stamp) => {
                  const ch = stamp.characterId ? memberById.get(stamp.characterId) : undefined;
                  const band = stamp.bandSlug ? getBandBySlug(stamp.bandSlug) : undefined;
                  const candidates = getStampCandidates(stamp, server);
                  const imgSrc = candidates[0] || "";
                  const hasVoice = Boolean(stamp.voice);
                  const isPlaying = playingId === stamp.id;
                  return (
                    <li
                      key={`${stamp.id}-${server}`}
                      className="stamp-card"
                      style={{ ["--stamp-accent" as string]: band?.colors.primary ?? "#ff5a7a" }}
                    >
                      <button
                        type="button"
                        className="stamp-card__preview relative"
                        onClick={() => setActiveStamp(stamp)}
                        aria-label={`Stamp #${stamp.id}`}
                      >
                        {stamp.category === "cn_ranking" ? (
                          <span className="stamp-card__tag is-cn">国服Q版</span>
                        ) : stamp.category === "special" ? (
                          <span className="stamp-card__tag is-special">特别版</span>
                        ) : null}

                        {hasVoice ? (
                          <span
                            role="button"
                            tabIndex={0}
                            className={cn("stamp-card__voice-btn", isPlaying && "is-playing")}
                            onClick={(e) => handlePlayVoice(stamp, e)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handlePlayVoice(stamp);
                              }
                            }}
                            title={locale === "en" ? "Play voice" : locale === "ja" ? "音声を再生" : "点击播放表情语音"}
                          >
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden>
                              <path
                                d="M3.5 7.5h3.2L11 4v12l-4.3-3.5H3.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"
                                fill="currentColor"
                              />
                              <path
                                d="M14 7a4.2 4.2 0 0 1 0 6M16.2 4.8a7.2 7.2 0 0 1 0 10.4"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                              />
                            </svg>
                            <span>{isPlaying ? "播放中" : "语音"}</span>
                          </span>
                        ) : null}

                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgSrc}
                          alt={ch ? `${getCharacterName(ch, locale)} Stamp #${stamp.id}` : `Stamp #${stamp.id}`}
                          loading="lazy"
                          decoding="async"
                          className="stamp-card__img"
                          onError={(e) => handleImgFallback(e, candidates)}
                        />
                      </button>

                      <div className="stamp-card__footer">
                        <span className="stamp-card__name">
                          {ch
                            ? getCharacterName(ch, locale)
                            : stamp.category === "cn_ranking"
                              ? `国服限定 #${stamp.id}`
                              : `#${stamp.id}`}
                        </span>
                        <button
                          type="button"
                          className="stamp-card__dl"
                          disabled={downloadingId === stamp.id}
                          onClick={() => void handleDownload(stamp)}
                          title={locale === "en" ? "Save PNG" : locale === "ja" ? "PNG保存" : "一键保存 PNG"}
                        >
                          {downloadingId === stamp.id ? "..." : locale === "en" ? "Save" : locale === "ja" ? "保存" : "保存"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {visible < filtered.length ? (
                <div className="mt-10 flex justify-center">
                  <GlassButton variant="ghost" onClick={() => setVisible((v) => v + 48)}>
                    {locale === "en"
                      ? `Load More (${filtered.length - visible} left)`
                      : locale === "ja"
                        ? `もっと見る（残り ${filtered.length - visible} 件）`
                        : `加载更多表情包（剩余 ${filtered.length - visible} 个）`}
                  </GlassButton>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      {activeStamp ? (
        <div
          className="stamp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveStamp(null)}
        >
          <div className="stamp-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="stamp-modal__close"
              onClick={() => setActiveStamp(null)}
              aria-label="Close"
            >
              ×
            </button>
            <div className="stamp-modal__stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${activeStamp.id}-${server}`}
                src={getStampImgUrl(activeStamp, server, false)}
                alt={`Stamp #${activeStamp.id}`}
                className="stamp-modal__img"
                onError={(e) => handleImgFallback(e, getStampCandidates(activeStamp, server))}
              />
            </div>
            <div className="stamp-modal__meta">
              <strong>
                {activeStamp.characterId && memberById.get(activeStamp.characterId)
                  ? getCharacterName(memberById.get(activeStamp.characterId)!, locale)
                  : activeStamp.category === "cn_ranking"
                    ? "国服冲榜 / 限定 Q 版"
                    : "BanG Dream!"}
                {" · "}#{activeStamp.id}
              </strong>
              <div className="stamp-modal__actions">
                {activeStamp.voice ? (
                  <button
                    type="button"
                    className={cn(
                      "stamp-modal__btn stamp-modal__btn--voice",
                      playingId === activeStamp.id && "is-playing"
                    )}
                    onClick={() => handlePlayVoice(activeStamp)}
                  >
                    {playingId === activeStamp.id ? "❚❚ 停止语音" : "▶ 播放表情语音"}
                  </button>
                ) : null}
                {!activeStamp.customPath && activeStamp.category !== "cn_ranking" ? (
                  <button
                    type="button"
                    className="stamp-modal__btn"
                    onClick={() => setServer((s) => (s === "cn" ? "jp" : "cn"))}
                  >
                    {server === "cn" ? "切换日服原版" : "切换国服中文版"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="stamp-modal__btn stamp-modal__btn--primary"
                  onClick={() => void handleDownload(activeStamp)}
                >
                  {locale === "en" ? "Save PNG" : locale === "ja" ? "PNGを保存" : "一键保存高清 PNG"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
