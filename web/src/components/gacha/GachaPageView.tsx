"use client";

import { useEffect, useMemo, useState } from "react";
import { AssetImage } from "@/components/ui/AssetImage";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { CardCornerBadges } from "@/components/cards/CardCornerBadges";
import { CardFavoriteButton } from "@/components/cards/CardFavoriteButton";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { fetchCardsCatalog, getCharacterSummaries } from "@/lib/data";
import { getCardStarCount } from "@/lib/card-attrs";
import { getBandName, getCardName, getCharacterName } from "@/lib/i18n/display";
import { BAND_THEMES, getBandByFolder, getBandByName } from "@/lib/themes";
import type { CardDisplayItem, CardVariant } from "@/lib/cards";
import type { CardData } from "@/lib/data-types";
import { cn } from "@/lib/utils";

type PoolMode = "standard" | "dreamfes";
type PenlightTier = "white" | "gold" | "rainbow";

interface PulledEntry {
  uid: string;
  display: CardDisplayItem;
  stars: number;
  isNewHigh: boolean;
}

function pickRandom<T>(arr: T[]): T | null {
  if (!arr.length) return null;
  return arr[Math.floor(Math.random() * arr.length)] ?? null;
}

function toPulledDisplay(card: CardData): CardDisplayItem {
  const trained = card.trained_file || card.trained_image;
  const untrained = card.untrained_file || card.untrained_image;
  const stars = getCardStarCount(card);
  const preferTrained = stars >= 4 && Boolean(trained);
  const variant: CardVariant = preferTrained ? "trained" : untrained ? "untrained" : "trained";
  const src = variant === "trained" ? trained || untrained : untrained || trained;
  return {
    key: `${card.id}-${variant}`,
    card,
    variant,
    src: src || "",
  };
}

function rollOneCard(
  buckets: Record<number, CardData[]>,
  fallbackPool: CardData[],
  mode: PoolMode,
  guaranteedThreePlus: boolean
): CardData | null {
  const r = Math.random() * 100;
  const rate5 = mode === "dreamfes" ? 4 : 2;
  const rate4 = mode === "dreamfes" ? 8 : 4;
  const rate3 = mode === "dreamfes" ? 18 : 14;

  let target = 2;
  if (r < rate5) target = 5;
  else if (r < rate5 + rate4) target = 4;
  else if (r < rate5 + rate4 + rate3 || guaranteedThreePlus) target = 3;

  const order =
    target === 5
      ? [5, 4, 3, 2, 1]
      : target === 4
        ? [4, 5, 3, 2, 1]
        : target === 3
          ? [3, 4, 5, 2, 1]
          : [2, 1, 3, 4, 5];

  for (const s of order) {
    const hit = pickRandom(buckets[s] ?? []);
    if (hit) return hit;
  }
  return pickRandom(fallbackPool);
}

function StarStoneIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("gacha-star-svg", className)} fill="none" aria-hidden>
      <path
        d="M12 2.2l2.85 6.1 6.65.85-4.9 4.55 1.25 6.6L12 17.1l-5.85 3.2 1.25-6.6-4.9-4.55 6.65-.85L12 2.2Z"
        fill="currentColor"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const GACHA_STATS_KEY = "bd-gacha-stats-v1";

export function GachaPageView() {
  const { t, locale } = useLocale();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [bandSlug, setBandSlug] = useState<string>("all");
  const [characterId, setCharacterId] = useState<string>("all");
  const [poolMode, setPoolMode] = useState<PoolMode>("dreamfes");
  const [results, setResults] = useState<PulledEntry[]>([]);
  const [pullBatchId, setPullBatchId] = useState(0);
  const [penlight, setPenlight] = useState<PenlightTier | null>(null);
  const [detail, setDetail] = useState<CardDisplayItem | null>(null);
  const [stats, setStats] = useState({ total: 0, s5: 0, s4: 0, s3: 0 });
  const [favAllNote, setFavAllNote] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(GACHA_STATS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{ total: number; s5: number; s4: number; s3: number }>;
      if (typeof parsed.total === "number" && parsed.total > 0) {
        const raf = window.requestAnimationFrame(() => {
          setStats({
            total: parsed.total ?? 0,
            s5: parsed.s5 ?? 0,
            s4: parsed.s4 ?? 0,
            s3: parsed.s3 ?? 0,
          });
        });
        return () => window.cancelAnimationFrame(raf);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const allMembers = useMemo(() => getCharacterSummaries(), []);

  useEffect(() => {
    let cancelled = false;
    fetchCardsCatalog()
      .then((cards) => {
        if (!cancelled) setCatalog(cards);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bandMembers = useMemo(() => {
    if (bandSlug === "all") return allMembers;
    const band = BAND_THEMES.find((b) => b.slug === bandSlug);
    if (!band) return allMembers;
    return allMembers.filter((m) => m.band_folder === band.folder);
  }, [allMembers, bandSlug]);

  const pool = useMemo(() => {
    if (!catalog) return [];
    const band = bandSlug === "all" ? undefined : BAND_THEMES.find((b) => b.slug === bandSlug);
    return catalog.filter((card) => {
      if (!(card.trained_file || card.untrained_file || card.trained_image || card.untrained_image)) {
        return false;
      }
      if (band && card.band_folder !== band.folder) return false;
      if (characterId !== "all" && String(card.character_id) !== characterId) return false;
      return true;
    });
  }, [bandSlug, catalog, characterId]);

  const buckets = useMemo(() => {
    const map: Record<number, CardData[]> = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const card of pool) {
      const s = getCardStarCount(card) || 2;
      const bucket = map[Math.min(5, Math.max(1, s))];
      if (bucket) bucket.push(card);
    }
    return map;
  }, [pool]);

  const doPull = (count: 1 | 10) => {
    if (!pool.length) return;
    const nextBatch = pullBatchId + 1;
    const drawn: PulledEntry[] = [];
    let maxStar = 2;
    let c5 = 0;
    let c4 = 0;
    let c3 = 0;

    for (let i = 0; i < count; i++) {
      const guaranteed = count === 10 && i === 9 && maxStar < 3;
      const card = rollOneCard(buckets, pool, poolMode, guaranteed);
      if (!card) continue;
      const stars = getCardStarCount(card) || 2;
      if (stars > maxStar) maxStar = stars;
      if (stars >= 5) c5 += 1;
      else if (stars === 4) c4 += 1;
      else if (stars === 3) c3 += 1;

      drawn.push({
        uid: `${nextBatch}-${i}-${card.id}`,
        display: toPulledDisplay(card),
        stars,
        isNewHigh: stars >= 4,
      });
    }

    const tier: PenlightTier = maxStar >= 4 ? "rainbow" : maxStar >= 3 ? "gold" : "white";
    setPenlight(tier);
    setPullBatchId(nextBatch);
    setResults(drawn);
    setFavAllNote("");
    setStats((prev) => {
      const next = {
        total: prev.total + drawn.length,
        s5: prev.s5 + c5,
        s4: prev.s4 + c4,
        s3: prev.s3 + c3,
      };
      try {
        localStorage.setItem(GACHA_STATS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const resetStats = () => {
    setResults([]);
    setPenlight(null);
    setFavAllNote("");
    const empty = { total: 0, s5: 0, s4: 0, s3: 0 };
    setStats(empty);
    try {
      localStorage.removeItem(GACHA_STATS_KEY);
    } catch {
      // ignore
    }
  };

  const highStarResults = useMemo(() => results.filter((r) => r.stars >= 4), [results]);

  const favoriteAllHighStars = () => {
    let added = 0;
    const seen = new Set<string>();
    for (const entry of highStarResults) {
      const key = entry.display.key;
      if (seen.has(key)) continue;
      seen.add(key);
      if (!isFavorite(key)) {
        toggleFavorite(key, entry.display.card, entry.display.variant);
        added += 1;
      }
    }
    setFavAllNote(
      added > 0
        ? locale === "en"
          ? `Saved +${added} 4★/5★ cards!`
          : locale === "ja"
            ? `★4・★5を ${added} 枚お気に入り登録しました`
            : `已一键收藏 ${added} 张 4★/5★ 卡面！`
        : locale === "en"
          ? "All 4★/5★ cards already saved"
          : locale === "ja"
            ? "すべてお気に入り済みです"
            : "本次高星卡已全部在收藏夹中"
    );
  };

  const detailItems = useMemo(() => results.map((r) => r.display), [results]);
  const detailAccent = useMemo(() => {
    if (!detail) return "#ff5a7a";
    const band =
      (detail.card.band_folder ? getBandByFolder(detail.card.band_folder) : undefined) ??
      (detail.card.band ? getBandByName(detail.card.band) : undefined);
    return band?.colors.primary ?? "#ff5a7a";
  }, [detail]);

  const penlightLabel =
    penlight === "rainbow"
      ? locale === "en"
        ? "RAINBOW PENLIGHT!! 4★ / 5★ HIT!"
        : locale === "ja"
          ? "虹サイリウム！！★4・★5確定演出！"
          : "✦ 彩虹荧光棒闪耀！出货 4★ / 5★"
      : penlight === "gold"
        ? locale === "en"
          ? "GOLD PENLIGHT! 3★ Guaranteed"
          : locale === "ja"
            ? "金サイリウム！★3以上確定"
            : "★ 金色荧光棒！3★ 以上出货"
        : penlight === "white"
          ? locale === "en"
            ? "WHITE PENLIGHT"
            : locale === "ja"
              ? "白サイリウム"
              : "☆ 白色荧光棒"
          : "";

  return (
    <div className="museum-page gacha-page">
      <BandBackButton color="#ff5a7a" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-24 sm:pt-32">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Gacha Simulator" : locale === "ja" ? "ガチャシミュレーター" : "模拟十连抽卡"}
            subtitle={
              locale === "en"
                ? "Pull from all 2,390 real BanG Dream! cards with authentic penlight animations."
                : locale === "ja"
                  ? "全2,390枚のカードから単発・10連ガチャを体験！お気に入り保存もワンタップ。"
                  : "基于馆藏全部 2,390 张真实卡面，体验手游荧光棒出货演出，抽中心仪卡可一键加入收藏。"
            }
          />

          <GlassPanel className="gacha-console p-5 sm:p-7">
            <div className="gacha-filters">
              <label className="gacha-select-field">
                <span>{t("costumes.filterBand")}</span>
                <select
                  value={bandSlug}
                  onChange={(e) => {
                    setBandSlug(e.target.value);
                    setCharacterId("all");
                  }}
                >
                  <option value="all">{t("costumes.allBands")}</option>
                  {BAND_THEMES.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {getBandName(b, locale)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="gacha-select-field">
                <span>{t("costumes.filterMember")}</span>
                <select value={characterId} onChange={(e) => setCharacterId(e.target.value)}>
                  <option value="all">{t("costumes.allMembers")}</option>
                  {bandMembers.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {getCharacterName(m, locale)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="gacha-mode-toggle" role="radiogroup" aria-label="Gacha rate mode">
                <button
                  type="button"
                  role="radio"
                  aria-checked={poolMode === "dreamfes"}
                  className={cn("music-page__chip", poolMode === "dreamfes" && "music-page__chip--active")}
                  onClick={() => setPoolMode("dreamfes")}
                >
                  ✦ {locale === "en" ? "DreamFes 2×" : locale === "ja" ? "ドリフェス2倍" : "Fes 双倍池 (12%)"}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={poolMode === "standard"}
                  className={cn("music-page__chip", poolMode === "standard" && "music-page__chip--active")}
                  onClick={() => setPoolMode("standard")}
                >
                  ★ {locale === "en" ? "Standard (6%)" : locale === "ja" ? "通常確率(6%)" : "标准池 (6%)"}
                </button>
              </div>
            </div>

            <div className="gacha-pull-bar">
              <button
                type="button"
                disabled={!pool.length}
                className="gacha-pull-btn gacha-pull-btn--single"
                onClick={() => doPull(1)}
              >
                <span className="gacha-pull-btn__main">
                  <StarStoneIcon />
                  {locale === "en" ? "1× Pull" : locale === "ja" ? "1回ガチャ" : "单抽 1 次"}
                </span>
                <span className="gacha-pull-btn__cost">
                  <StarStoneIcon className="gacha-star-svg--sm" /> 250
                </span>
              </button>

              <button
                type="button"
                disabled={!pool.length}
                className="gacha-pull-btn gacha-pull-btn--ten"
                onClick={() => doPull(10)}
              >
                <span className="gacha-pull-btn__main">
                  <StarStoneIcon />
                  {locale === "en" ? "10× Pull (3★+ Guaranteed)" : locale === "ja" ? "10回ガチャ (★3以上確定)" : "十连抽卡（保底 3★+）"}
                </span>
                <span className="gacha-pull-btn__cost">
                  <StarStoneIcon className="gacha-star-svg--sm" /> 2,500
                </span>
              </button>

              {highStarResults.length > 0 ? (
                <button type="button" className="gacha-reset-btn" onClick={favoriteAllHighStars}>
                  ♥ {locale === "en" ? `Save all 4★/5★ (${highStarResults.length})` : locale === "ja" ? `★4/5一括保存 (${highStarResults.length})` : `一键收藏 4★/5★ (${highStarResults.length})`}
                </button>
              ) : null}

              {stats.total > 0 ? (
                <button type="button" className="gacha-reset-btn" onClick={resetStats}>
                  ↺ {locale === "en" ? "Reset" : locale === "ja" ? "リセット" : "重置记录"}
                </button>
              ) : null}
            </div>
            {favAllNote ? <p className="mt-2 text-xs font-bold text-[var(--brand-pink-ink)]">{favAllNote}</p> : null}

            <div className="gacha-stats-strip">
              <span>
                {locale === "en" ? "Pool" : locale === "ja" ? "対象" : "当前卡池"}: <strong>{pool.length}</strong>
              </span>
              <span>
                {locale === "en" ? "Pulls" : locale === "ja" ? "累計" : "已抽"}: <strong>{stats.total}</strong>
              </span>
              <span>
                ★5: <strong className="gacha-stat-rainbow">{stats.s5}</strong>
              </span>
              <span>
                ★4: <strong className="gacha-stat-rainbow">{stats.s4}</strong>
              </span>
              <span>
                ★3: <strong className="gacha-stat-gold">{stats.s3}</strong>
              </span>
              <span>
                Stars: <strong>{(stats.total * 250).toLocaleString()} ★</strong>
              </span>
            </div>
          </GlassPanel>

          {penlight ? (
            <div
              key={pullBatchId}
              className={cn("gacha-penlight-banner", `gacha-penlight-banner--${penlight}`)}
              role="status"
            >
              <span className="gacha-stage-burst" aria-hidden />
              <span className="gacha-penlight-sticks" aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span>{penlightLabel}</span>
            </div>
          ) : null}

          {loadError ? (
            <p className="mt-10 text-center text-[var(--text-secondary)]">{t("favorites.loadError")}</p>
          ) : !catalog ? (
            <div className="mt-12 flex justify-center">
              <div className="cute-loader" aria-hidden>
                <span />
                <span />
                <span />
              </div>
            </div>
          ) : results.length === 0 ? (
            <GlassPanel className="mt-8 p-10 text-center">
              <p className="text-base font-bold text-[var(--text-primary)]">
                {locale === "en"
                  ? "Ready at CiRCLE Stage! Tap 10× Pull to start."
                  : locale === "ja"
                    ? "準備OK！10回ガチャを押してライブスタート！"
                    : "已就绪！点击上方「十连抽卡」试试今天的欧气吧 ♪"}
              </p>
            </GlassPanel>
          ) : (
            <ul className="gacha-results-grid" key={`grid-${pullBatchId}`}>
              {results.map((entry, idx) => {
                const name = getCardName(entry.display.card, locale);
                return (
                  <li
                    key={entry.uid}
                    className={cn(
                      "gacha-result-card",
                      entry.stars >= 5
                        ? "gacha-result-card--s5"
                        : entry.stars === 4
                          ? "gacha-result-card--s4"
                          : entry.stars === 3
                            ? "gacha-result-card--s3"
                            : "gacha-result-card--s2"
                    )}
                    style={{ animationDelay: `${idx * 55}ms` }}
                  >
                    <CardFavoriteButton
                      displayKey={entry.display.key}
                      card={entry.display.card}
                      variant={entry.display.variant}
                    />
                    <button
                      type="button"
                      className="gacha-result-card__btn"
                      onClick={() => setDetail(entry.display)}
                    >
                      <span className="gacha-result-card__art">
                        <AssetImage
                          src={entry.display.src}
                          alt={name}
                          fill
                          variant="mobile"
                          className="object-cover"
                        />
                        {entry.stars >= 4 ? <span className="gacha-result-card__holo" aria-hidden /> : null}
                      </span>
                      <span className="gacha-result-card__meta">
                        <CardCornerBadges
                          card={entry.display.card}
                          variant={entry.display.variant}
                          compact
                        />
                        <span className="gacha-result-card__name">{name}</span>
                        <span className="gacha-result-card__char">
                          {entry.display.card.character_name_cn || entry.display.card.character_name_jp}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <CardDetailModal
        item={detail}
        items={detailItems}
        onSelectItem={setDetail}
        onClose={() => setDetail(null)}
        themeColor={detailAccent}
      />
    </div>
  );
}
