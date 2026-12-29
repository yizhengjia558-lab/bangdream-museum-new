"use client";

import { useEffect, useMemo, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCharacterSummaries } from "@/lib/data";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import { BAND_THEMES, getBandBySlug } from "@/lib/themes";
import { assetUrl, cn } from "@/lib/utils";

type StampCategory = "standard" | "cn_ranking" | "special";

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
}

type AssetServer = "cn" | "tw" | "jp" | "en" | "kr";

function getStampCandidates(stamp: StampEntry, server: "cn" | "jp"): string[] {
  if (stamp.customPath) {
    return [`https://bestdori.com/assets/${stamp.customPath}`];
  }
  const order: AssetServer[] =
    server === "cn" ? ["cn", "tw", "jp", "en", "kr"] : ["jp", "cn", "tw", "en", "kr"];
  const urls: string[] = [];
  for (const srv of order) {
    const file = stamp[srv];
    if (file) {
      urls.push(`https://bestdori.com/assets/${srv}/stamp/01_rip/${file}.png`);
    }
  }
  return urls;
}

function getStampImgUrl(stamp: StampEntry, server: "cn" | "jp", viaProxy = false): string {
  const candidates = getStampCandidates(stamp, server);
  const raw = candidates[0] || "";
  if (!raw) return "";
  return viaProxy ? `https://images.weserv.nl/?url=${encodeURIComponent(raw.replace(/^https?:\/\//, ""))}` : raw;
}

function handleImgFallback(e: React.SyntheticEvent<HTMLImageElement>, candidates: string[]) {
  const img = e.currentTarget;
  const idx = Number(img.dataset.fbIdx || "0") + 1;
  if (idx < candidates.length) {
    img.dataset.fbIdx = String(idx);
    img.src = candidates[idx];
  } else if (idx === candidates.length && candidates[0]) {
    img.dataset.fbIdx = String(idx);
    img.src = `https://images.weserv.nl/?url=${encodeURIComponent(candidates[0].replace(/^https?:\/\//, ""))}`;
  }
}

export function StampsPageView() {
  const { locale } = useLocale();
  const [stamps, setStamps] = useState<StampEntry[] | null>(null);
  const [category, setCategory] = useState<"all" | StampCategory>("all");
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [bandSlug, setBandSlug] = useState<string>("all");
  const [charId, setCharId] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(48);
  const [activeStamp, setActiveStamp] = useState<StampEntry | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [toast, setToast] = useState("");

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

  const catCounts = useMemo(() => {
    const c = { all: 0, standard: 0, cn_ranking: 0, special: 0 };
    if (!stamps) return c;
    c.all = stamps.length;
    for (const s of stamps) {
      const cat = s.category || "standard";
      c[cat] += 1;
    }
    return c;
  }, [stamps]);

  const bandMembers = useMemo(() => {
    if (bandSlug === "all" || bandSlug === "other") return [];
    const band = getBandBySlug(bandSlug);
    if (!band) return [];
    return members.filter((m) => m.band_folder === band.folder || m.band === band.name);
  }, [bandSlug, members]);

  const categoryPool = useMemo(() => {
    if (!stamps) return [];
    if (category === "all") return stamps;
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categoryPool.filter((s) => {
      if (bandSlug === "other" && s.bandSlug !== null) return false;
      if (bandSlug !== "all" && bandSlug !== "other" && s.bandSlug !== bandSlug) return false;
      if (charId !== "all" && s.characterId !== charId) return false;
      if (q) {
        const ch = s.characterId ? memberById.get(s.characterId) : undefined;
        const hay = `${s.id} ${s.cn || ""} ${s.jp || ""} ${s.en || ""} ${ch?.name_cn || ""} ${ch?.name_jp || ""} ${ch?.name_en || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryPool, bandSlug, charId, query, memberById]);

  useEffect(() => {
    setVisible(48);
  }, [category, bandSlug, charId, query, server]);

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2400);
  };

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
      a.download = `bangdream-stamp-${ch?.name_en?.replace(/\s+/g, "-") || "special"}-${stamp.id}.png`;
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
      <BandBackButton color="#ff5a7a" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-28">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Multi-Live Stamp Gallery" : locale === "ja" ? "協力ライブ スタンプ図鑑" : "协力表情包图鉴"}
            subtitle={
              locale === "en"
                ? "Official Girls Band Party! stamps including CN ranking-reward chibi stickers, special collab & April Fools stamps."
                : locale === "ja"
                  ? "ガルパ協力ライブスタンプ・簡体字版ランキング限定ちびキャラ・コラボ特別版を完全収録。"
                  : "收录邦邦手游全部协力表情包，包含国服冲榜奖励 / B站限定 Q 版表情、常规角色贴纸与联动/愚人节特别版，支持一键保存 PNG。"
            }
          />

          <GlassPanel className="stamps-toolbar mb-6 p-5 sm:p-6">
            <div className="stamps-toolbar__top">
              <div className="comics-type-tabs" role="tablist" aria-label="Stamp category">
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "all"}
                  className={cn("comics-type-btn", category === "all" && "is-active")}
                  onClick={() => setCategory("all")}
                >
                  {locale === "en" ? "All" : locale === "ja" ? "すべて" : "全部"} ({catCounts.all})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "cn_ranking"}
                  className={cn("comics-type-btn", category === "cn_ranking" && "is-active")}
                  onClick={() => setCategory("cn_ranking")}
                >
                  {locale === "en" ? "CN Ranking / Chibi" : locale === "ja" ? "国服限定ちび" : "国服冲榜 / Q版限定"} ({catCounts.cn_ranking})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "standard"}
                  className={cn("comics-type-btn", category === "standard" && "is-active")}
                  onClick={() => setCategory("standard")}
                >
                  {locale === "en" ? "Standard" : locale === "ja" ? "通常スタンプ" : "常规角色表情"} ({catCounts.standard})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={category === "special"}
                  className={cn("comics-type-btn", category === "special" && "is-active")}
                  onClick={() => setCategory("special")}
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
                      : "搜索角色名、乐队或表情包编号（如：香澄、友希那、美咲、爱音）..."
                }
              />
            </div>

            <div className="stamps-chip-row">
              <button
                type="button"
                className={cn("music-page__chip", bandSlug === "all" && "music-page__chip--active")}
                onClick={() => {
                  setBandSlug("all");
                  setCharId("all");
                }}
              >
                {locale === "en" ? "All Bands" : locale === "ja" ? "すべて" : "全部乐队"} ({categoryPool.length})
              </button>
              {BAND_THEMES.map((band) => {
                const cnt = bandCounts.map.get(band.slug) || 0;
                return (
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
                    {getBandName(band, locale)} ({cnt})
                  </button>
                );
              })}
              {bandCounts.other > 0 ? (
                <button
                  type="button"
                  className={cn("music-page__chip", bandSlug === "other" && "music-page__chip--active")}
                  onClick={() => {
                    setBandSlug("other");
                    setCharId("all");
                  }}
                >
                  {locale === "en" ? "Group / Other" : locale === "ja" ? "その他・集合" : "全员 / 联动 / 其他"} ({bandCounts.other})
                </button>
              ) : null}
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
                ? `Showing ${shown.length} of ${filtered.length} stamps`
                : locale === "ja"
                  ? `${filtered.length} 件中 ${shown.length} 件を表示`
                  : `共找到 ${filtered.length} 个表情包 · 当前展示 ${shown.length} 个`}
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
                          {ch ? getCharacterName(ch, locale) : stamp.category === "cn_ranking" ? `国服限定 #${stamp.id}` : `#${stamp.id}`}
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
                {!activeStamp.customPath ? (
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
