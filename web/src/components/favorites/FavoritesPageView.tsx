"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { AssetImage } from "@/components/ui/AssetImage";
import { CardGalleryItem } from "@/components/cards/CardGalleryItem";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { MuseumCollectionShareCard } from "@/components/favorites/MuseumCollectionShareCard";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useCollection } from "@/components/collection/CollectionProvider";
import { SongJacketImage } from "@/components/music/SongJacketImage";
import { useMusicPlayer } from "@/components/music/MusicPlayerProvider";
import { useGlobalSearch } from "@/components/search/GlobalSearchProvider";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { BandLogo } from "@/components/ui/BandLogo";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { expandCardDisplays, type CardDisplayItem } from "@/lib/cards";
import { buildMemberMap, filterCardsBySearch } from "@/lib/card-search";
import { fetchCardsCatalog, fetchSongsCatalog } from "@/lib/data";
import type { CardData, SongData } from "@/lib/data-types";
import { resolveFavoriteDisplays } from "@/lib/favorites";
import { getBandName, getCardName } from "@/lib/i18n/display";
import {
  filterSongsByQuery,
  formatSongTime,
  getSongAltTitle,
  getSongTitle,
  resolveSongBand,
} from "@/lib/songs";
import { BAND_THEMES, getBandByFolder, getBandByName, type BandTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";

type FavTab = "cards" | "owned" | "wishlist" | "songs";

function resolveFavoriteBand(item: CardDisplayItem): BandTheme | undefined {
  return (
    (item.card.band_folder ? getBandByFolder(item.card.band_folder) : undefined) ??
    (item.card.band ? getBandByName(item.card.band) : undefined)
  );
}

export function FavoritesPageView() {
  const { t, locale } = useLocale();
  const { favorites, records, count: cardCount, ready, reconcileWithDisplays, importFavorites } = useFavorites();
  const { owned, wishlist, ownedCount, wishlistCount, getStats } = useCollection();
  const {
    favoriteIds,
    playSong,
    current,
    playing,
    isSongFavorite,
    toggleSongFavorite,
  } = useMusicPlayer();
  const { query, hasQuery } = useGlobalSearch();
  const [tab, setTab] = useState<FavTab>("cards");
  const [cardViewMode, setCardViewMode] = useState<"gallery" | "badges">("gallery");
  const [bandFilter, setBandFilter] = useState<string>("all");
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupInput, setBackupInput] = useState("");
  const [backupStatus, setBackupStatus] = useState("");
  const [visible, setVisible] = useState(24);
  const [lightbox, setLightbox] = useState<CardDisplayItem | null>(null);
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [songs, setSongs] = useState<SongData[] | null>(null);
  const [songsError, setSongsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchCardsCatalog()
      .then((cards) => {
        if (!cancelled) setCatalog(cards);
      })
      .catch(() => {
        if (!cancelled) setCatalogError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchSongsCatalog()
      .then((list) => {
        if (!cancelled) setSongs(list);
      })
      .catch(() => {
        if (!cancelled) setSongsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const memberMap = useMemo(() => (catalog ? buildMemberMap() : new Map()), [catalog]);
  const allDisplays = useMemo(() => (catalog ? expandCardDisplays(catalog) : []), [catalog]);

  useEffect(() => {
    if (!ready || !allDisplays.length) return;
    reconcileWithDisplays(allDisplays);
  }, [ready, allDisplays, reconcileWithDisplays]);

  const favoriteDisplays = useMemo(() => {
    if (!allDisplays.length) return [];
    return resolveFavoriteDisplays(favorites, records, allDisplays);
  }, [allDisplays, favorites, records]);

  const availableBands = useMemo(() => {
    const map = new Map<string, { slug: string; label: string; color: string; count: number }>();
    for (const item of favoriteDisplays) {
      const band = resolveFavoriteBand(item);
      const slug = band?.slug ?? "other";
      const label = band ? getBandName(band, locale) : item.card.band || t("favorites.ungrouped");
      const color = band?.colors.primary ?? "#ff5a7a";
      const prev = map.get(slug);
      map.set(slug, { slug, label, color, count: (prev?.count ?? 0) + 1 });
    }
    return [...map.values()];
  }, [favoriteDisplays, locale, t]);

  const effectiveBandFilter =
    bandFilter !== "all" && availableBands.some((b) => b.slug === bandFilter) ? bandFilter : "all";

  const filteredCards = useMemo(() => {
    let base = favoriteDisplays;
    if (effectiveBandFilter !== "all") {
      base = base.filter((item) => (resolveFavoriteBand(item)?.slug ?? "other") === effectiveBandFilter);
    }
    if (!hasQuery || !catalog) return base;
    const favoriteCards = catalog.filter((card) =>
      base.some((display) => display.card.id === card.id)
    );
    const matchedCards = filterCardsBySearch(favoriteCards, query, memberMap);
    const matchedIds = new Set(matchedCards.map((card) => card.id));
    return base.filter((display) => matchedIds.has(display.card.id));
  }, [effectiveBandFilter, catalog, favoriteDisplays, hasQuery, memberMap, query]);

  const ownedDisplays = useMemo(() => {
    if (!catalog || owned.length === 0) return [];
    const ownedSet = new Set(owned);
    const cards = catalog.filter((c) => ownedSet.has(c.id));
    return cards
      .map((card) => {
        const variant = (card.trained_file || card.trained_image ? "trained" : "untrained") as "trained" | "untrained";
        const src = card.trained_file || card.trained_image || card.untrained_file || card.untrained_image || "";
        if (!src) return null;
        return { key: `${card.id}-${variant}`, card, variant, src } satisfies CardDisplayItem;
      })
      .filter(Boolean) as CardDisplayItem[];
  }, [catalog, owned]);

  const wishlistDisplays = useMemo(() => {
    if (!catalog || wishlist.length === 0) return [];
    const wishSet = new Set(wishlist);
    const cards = catalog.filter((c) => wishSet.has(c.id));
    return cards
      .map((card) => {
        const variant = (card.trained_file || card.trained_image ? "trained" : "untrained") as "trained" | "untrained";
        const src = card.trained_file || card.trained_image || card.untrained_file || card.untrained_image || "";
        if (!src) return null;
        return { key: `${card.id}-${variant}`, card, variant, src } satisfies CardDisplayItem;
      })
      .filter(Boolean) as CardDisplayItem[];
  }, [catalog, wishlist]);

  const bandProgressList = useMemo(() => {
    if (!catalog) return [];
    return BAND_THEMES.map((band) => {
      const bandCards = catalog.filter(
        (c) => c.band_folder === band.folder || c.band === band.name
      );
      return {
        band,
        stats: getStats(bandCards),
      };
    });
  }, [catalog, getStats]);

  const totalCatalogStats = useMemo(() => (catalog ? getStats(catalog) : null), [catalog, getStats]);

  const favoriteSongs = useMemo(() => {
    if (!songs || favoriteIds.length === 0) return [];
    const byId = new Map(songs.map((song) => [song.id, song]));
    return favoriteIds.map((id) => byId.get(id)).filter(Boolean) as SongData[];
  }, [songs, favoriteIds]);

  const filteredSongs = useMemo(() => {
    if (!hasQuery) return favoriteSongs;
    return filterSongsByQuery(favoriteSongs, query);
  }, [favoriteSongs, hasQuery, query]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setVisible(24));
    return () => window.cancelAnimationFrame(raf);
  }, [query, tab]);

  // Prefer opening the tab that has content when landing.
  useEffect(() => {
    if (cardCount === 0 && favoriteIds.length > 0) {
      const raf = window.requestAnimationFrame(() => setTab("songs"));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [cardCount, favoriteIds.length]);

  const grouped = useMemo(() => {
    const map = new Map<string, { band?: BandTheme; label: string; items: CardDisplayItem[] }>();
    for (const item of filteredCards) {
      const band = resolveFavoriteBand(item);
      const key = band?.slug ?? (item.card.band || item.card.band_folder || t("favorites.ungrouped"));
      const label = band?.name ?? (item.card.band || item.card.band_folder || t("favorites.ungrouped"));
      const entry = map.get(key) ?? { band, label, items: [] };
      entry.items.push(item);
      map.set(key, entry);
    }
    return [...map.entries()];
  }, [filteredCards, t]);

  const shownGroups = useMemo(() => {
    let remaining = visible;
    const out: Array<[string, { band?: BandTheme; label: string; items: CardDisplayItem[] }]> = [];
    for (const [key, group] of grouped) {
      if (remaining <= 0) break;
      const slice = group.items.slice(0, remaining);
      remaining -= slice.length;
      out.push([key, { ...group, items: slice }]);
    }
    return out;
  }, [grouped, visible]);

  const shownSongs = filteredSongs.slice(0, visible);
  const totalCount = cardCount + favoriteIds.length;
  const cardsLoading = cardCount > 0 && !catalog && !catalogError;
  const songsLoading = favoriteIds.length > 0 && !songs && !songsError;
  const unresolved =
    cardCount > 0 && !cardsLoading && !catalogError && favoriteDisplays.length === 0 && !hasQuery;
  const detailAccent =
    (lightbox && resolveFavoriteBand(lightbox)?.colors.primary) || "#e9435e";

  return (
    <>
      <BandBackButton color="#e9435e" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-28">
        <div className="pointer-events-none absolute inset-0 bloom-layer opacity-50" aria-hidden />
        <div className="relative page-container">
          <SectionHeading title={t("favorites.title")} subtitle={t("favorites.subtitle")} />

          <GlassPanel className="favorites-summary mb-6 p-6 sm:p-8">
            <div className="favorites-summary__top">
              <div>
                <p className="favorites-count">
                  {t("favorites.countMixed")
                    .replace("{cards}", String(favoriteDisplays.length || cardCount))
                    .replace("{songs}", String(favoriteIds.length))}
                </p>
                {totalCount > 0 && (
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">{t("favorites.hint")}</p>
                )}
              </div>
              <div className="favorites-backup-actions">
                <button
                  type="button"
                  className="favorites-backup-btn"
                  onClick={() => {
                    const code = JSON.stringify({
                      v: 2,
                      keys: favorites,
                      records,
                      songs: favoriteIds,
                      updatedAt: Date.now(),
                    });
                    const openManualCopy = () => {
                      setBackupInput(code);
                      setBackupOpen(true);
                      setBackupStatus(
                        locale === "en"
                          ? "Copy from box below"
                          : locale === "ja"
                            ? "下の欄からコピーしてください"
                            : "请从下方输入框手动复制备份码"
                      );
                    };
                    if (!navigator.clipboard?.writeText) {
                      openManualCopy();
                      return;
                    }
                    void navigator.clipboard.writeText(code).then(
                      () => {
                        setBackupStatus(
                          locale === "en"
                            ? "Backup code copied!"
                            : locale === "ja"
                              ? "バックアップコードをコピーしました"
                              : "已复制收藏备份码到剪贴板！"
                        );
                        window.setTimeout(() => setBackupStatus(""), 2600);
                      },
                      openManualCopy
                    );
                  }}
                >
                  <svg viewBox="0 0 20 20" className="ui-inline-svg" fill="none" aria-hidden>
                    <rect x="6.5" y="6.5" width="9.5" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M13.5 6.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1.5" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                  {locale === "en" ? "Copy Backup" : locale === "ja" ? "バックアップコピー" : "复制备份码"}
                </button>
                <button
                  type="button"
                  className="favorites-backup-btn"
                  onClick={() => setBackupOpen((v) => !v)}
                >
                  <svg viewBox="0 0 20 20" className="ui-inline-svg" fill="none" aria-hidden>
                    <path d="M10 3.5v8.5m0 0-3-3m3 3 3-3M4 13.5v1.5a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 15v-1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {locale === "en" ? "Import" : locale === "ja" ? "インポート" : "导入恢复"}
                </button>
              </div>
            </div>

            {backupStatus ? <p className="favorites-backup-status">{backupStatus}</p> : null}

            {backupOpen ? (
              <div className="favorites-backup-box">
                <textarea
                  className="favorites-backup-textarea"
                  rows={3}
                  value={backupInput}
                  onChange={(e) => setBackupInput(e.target.value)}
                  placeholder={
                    locale === "en"
                      ? "Paste backup JSON code here…"
                      : locale === "ja"
                        ? "バックアップJSONを貼り付け…"
                        : "在此粘贴之前导出的收藏备份码（JSON）…"
                  }
                />
                <div className="favorites-backup-box__actions">
                  <button
                    type="button"
                    className="favorites-backup-btn favorites-backup-btn--primary"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(backupInput.trim()) as {
                          keys?: unknown;
                          records?: unknown;
                          songs?: unknown;
                        };
                        const keys = Array.isArray(parsed.keys)
                          ? parsed.keys.filter((k): k is string => typeof k === "string")
                          : [];
                        const recs = Array.isArray(parsed.records) ? parsed.records : [];
                        const songIds = Array.isArray(parsed.songs)
                          ? parsed.songs.filter((id): id is number => typeof id === "number")
                          : [];
                        const addedCards = keys.length
                          ? importFavorites({
                              v: 2,
                              keys,
                              records: recs as typeof records,
                              updatedAt: Date.now(),
                            })
                          : 0;
                        let addedSongs = 0;
                        for (const sid of new Set(songIds)) {
                          if (!isSongFavorite(sid)) {
                            toggleSongFavorite(sid);
                            addedSongs += 1;
                          }
                        }
                        setBackupStatus(
                          locale === "en"
                            ? `Imported +${addedCards} cards, +${addedSongs} songs`
                            : locale === "ja"
                              ? `カード +${addedCards}、楽曲 +${addedSongs} を復元しました`
                              : `已恢复：新增 ${addedCards} 张卡牌、${addedSongs} 首歌曲`
                        );
                        setBackupOpen(false);
                        setBackupInput("");
                        window.setTimeout(() => setBackupStatus(""), 3200);
                      } catch {
                        setBackupStatus(
                          locale === "en"
                            ? "Invalid backup code"
                            : locale === "ja"
                              ? "バックアップ形式が正しくありません"
                              : "备份码格式不正确，请确认完整粘贴"
                        );
                      }
                    }}
                  >
                    {locale === "en" ? "Restore" : locale === "ja" ? "復元する" : "确认导入"}
                  </button>
                  <button
                    type="button"
                    className="favorites-backup-btn"
                    onClick={() => setBackupOpen(false)}
                  >
                    {t("common.close")}
                  </button>
                </div>
              </div>
            ) : null}
          </GlassPanel>

          <MuseumCollectionShareCard catalog={catalog} />

          {tab === "cards" && availableBands.length > 1 ? (
            <div className="favorites-band-filters" role="group" aria-label={t("costumes.filterBand")}>
              <button
                type="button"
                className={cn("music-page__chip", effectiveBandFilter === "all" && "music-page__chip--active")}
                onClick={() => setBandFilter("all")}
              >
                {t("costumes.allBands")} ({favoriteDisplays.length})
              </button>
              {availableBands.map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  className={cn("music-page__chip", effectiveBandFilter === b.slug && "music-page__chip--active")}
                  style={effectiveBandFilter === b.slug ? { borderColor: b.color } : undefined}
                  onClick={() => setBandFilter(b.slug)}
                >
                  <span
                    className="favorites-band-dot"
                    style={{ background: b.color }}
                    aria-hidden
                  />
                  {b.label} ({b.count})
                </button>
              ))}
            </div>
          ) : null}

          <div className="favorites-tabs-row">
            <div className="favorites-tabs" role="tablist" aria-label={t("favorites.title")}>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "cards"}
                className={cn("favorites-tabs__btn", tab === "cards" && "is-active")}
                onClick={() => setTab("cards")}
              >
                {t("favorites.tabCards")}
                <span>{favoriteDisplays.length || cardCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "owned"}
                className={cn("favorites-tabs__btn", tab === "owned" && "is-active")}
                onClick={() => setTab("owned")}
              >
                {locale === "en" ? "Owned" : locale === "ja" ? "所持図鑑" : "已拥有图鉴"}
                <span>{ownedCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "wishlist"}
                className={cn("favorites-tabs__btn", tab === "wishlist" && "is-active")}
                onClick={() => setTab("wishlist")}
              >
                {locale === "en" ? "Wishlist" : locale === "ja" ? "欲しいもの" : "心愿单"}
                <span>{wishlistCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "songs"}
                className={cn("favorites-tabs__btn", tab === "songs" && "is-active")}
                onClick={() => setTab("songs")}
              >
                {t("favorites.tabSongs")}
                <span>{favoriteIds.length}</span>
              </button>
            </div>

            {tab === "cards" && filteredCards.length > 0 ? (
              <div className="favorites-view-toggle" role="group" aria-label="Display mode">
                <button
                  type="button"
                  className={cn("favorites-view-toggle__btn", cardViewMode === "gallery" && "is-active")}
                  onClick={() => setCardViewMode("gallery")}
                >
                  {locale === "en" ? "Gallery" : locale === "ja" ? "ギャラリー" : "画廊视图"}
                </button>
                <button
                  type="button"
                  className={cn("favorites-view-toggle__btn", cardViewMode === "badges" && "is-active")}
                  onClick={() => setCardViewMode("badges")}
                >
                  {locale === "en" ? "Pin Wall" : locale === "ja" ? "痛バ缶バッジ" : "吧唧痛包墙"}
                </button>
              </div>
            ) : null}
          </div>

          {tab === "owned" ? (
            <div className="collection-board">
              {totalCatalogStats ? (
                <GlassPanel className="collection-overview mb-8 p-6">
                  <div className="collection-overview__head">
                    <div>
                      <h3 className="collection-overview__title">
                        {locale === "en" ? "Museum Collection Completion" : locale === "ja" ? "全バンド図鑑コンプリート率" : "全乐队图鉴收集总览"}
                      </h3>
                      <p className="collection-overview__sub">
                        {locale === "en"
                          ? `${totalCatalogStats.owned} of ${totalCatalogStats.total} cards owned (${totalCatalogStats.percent}%)`
                          : locale === "ja"
                            ? `全 ${totalCatalogStats.total} 枚中 ${totalCatalogStats.owned} 枚所持（${totalCatalogStats.percent}%）`
                            : `已收集 ${totalCatalogStats.owned} / ${totalCatalogStats.total} 张卡面（总进度 ${totalCatalogStats.percent}%）`}
                      </p>
                    </div>
                  </div>
                  <div className="collection-band-grid">
                    {bandProgressList.map(({ band, stats }) => (
                      <div
                        key={band.slug}
                        className="collection-band-row"
                        style={{ ["--progress-accent" as string]: band.colors.primary }}
                      >
                        <div className="collection-band-row__meta">
                          <span>{getBandName(band, locale)}</span>
                          <b>
                            {stats.owned}/{stats.total} · {stats.percent}%
                          </b>
                        </div>
                        <div className="collection-progress-card__track">
                          <div
                            className="collection-progress-card__fill"
                            style={{ width: `${stats.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassPanel>
              ) : null}

              {ownedDisplays.length === 0 ? (
                <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                  <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
                  <p className="cute-empty__title">
                    {locale === "en" ? "No owned cards marked yet" : locale === "ja" ? "所持カードはまだありません" : "还没有标记已拥有的卡面"}
                  </p>
                  <p className="cute-empty__hint">
                    {locale === "en"
                      ? "Tap the check icon on any card to track your collection progress."
                      : locale === "ja"
                        ? "カード右上のチェックボタンで所持図鑑に登録できます。"
                        : "在任意乐队或角色卡面墙点击绿色勾选按钮，即可记录已拥有卡面并统计收集进度。"}
                  </p>
                  <div className="mt-8">
                    <GlassButton href="/bands/">{t("hero.explore")}</GlassButton>
                  </div>
                </GlassPanel>
              ) : (
                <ul className="card-gallery-grid">
                  {ownedDisplays.slice(0, visible).map((item, i) => (
                    <CardGalleryItem
                      key={item.key}
                      item={item}
                      index={i}
                      themeColor={resolveFavoriteBand(item)?.colors.primary ?? "#10b981"}
                      highlight={false}
                      disableAnchorId
                      onClick={() => setLightbox(item)}
                    />
                  ))}
                </ul>
              )}
              {visible < ownedDisplays.length ? (
                <div className="mt-10 flex justify-center">
                  <GlassButton variant="ghost" onClick={() => setVisible(visible + 24)}>
                    {t("card.loadMore")}
                  </GlassButton>
                </div>
              ) : null}
            </div>
          ) : tab === "wishlist" ? (
            wishlistDisplays.length === 0 ? (
              <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
                <p className="cute-empty__title">
                  {locale === "en" ? "Your wishlist is empty" : locale === "ja" ? "欲しいものリストは空です" : "心愿单还是空的"}
                </p>
                <p className="cute-empty__hint">
                  {locale === "en"
                    ? "Tap the star icon on any card you want to pull next!"
                    : locale === "ja"
                      ? "欲しいカードの星アイコンを押してリストに追加しよう！"
                      : "点击任意卡面的金色星星按钮，把最想抽到的梦中情卡加入心愿单吧！"}
                </p>
                <div className="mt-8">
                  <GlassButton href="/bands/">{t("hero.explore")}</GlassButton>
                </div>
              </GlassPanel>
            ) : (
              <>
                <ul className="card-gallery-grid">
                  {wishlistDisplays.slice(0, visible).map((item, i) => (
                    <CardGalleryItem
                      key={item.key}
                      item={item}
                      index={i}
                      themeColor={resolveFavoriteBand(item)?.colors.primary ?? "#f59e0b"}
                      highlight={false}
                      disableAnchorId
                      onClick={() => setLightbox(item)}
                    />
                  ))}
                </ul>
                {visible < wishlistDisplays.length ? (
                  <div className="mt-10 flex justify-center">
                    <GlassButton variant="ghost" onClick={() => setVisible(visible + 24)}>
                      {t("card.loadMore")}
                    </GlassButton>
                  </div>
                ) : null}
              </>
            )
          ) : totalCount === 0 ? (
            <GlassPanel className="favorites-empty cute-empty p-12 text-center">
              <div className="cute-empty__doodle cute-empty__doodle--heart" aria-hidden />
              <p className="cute-empty__title">{t("favorites.empty")}</p>
              <p className="cute-empty__hint">{t("favorites.emptyHint")}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <GlassButton href="/bands/">{t("hero.explore")}</GlassButton>
                <GlassButton href="/music/" variant="ghost">
                  {t("nav.music")}
                </GlassButton>
              </div>
            </GlassPanel>
          ) : tab === "cards" ? (
            catalogError ? (
              <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
                <p className="cute-empty__title">{t("favorites.loadError")}</p>
              </GlassPanel>
            ) : cardsLoading ? (
              <GlassPanel className="favorites-empty p-10 text-center">
                <div className="cute-loader" aria-hidden>
                  <span />
                  <span />
                  <span />
                </div>
              </GlassPanel>
            ) : cardCount === 0 ? (
              <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                <div className="cute-empty__doodle cute-empty__doodle--heart" aria-hidden />
                <p className="cute-empty__title">{t("favorites.emptyCards")}</p>
                <p className="cute-empty__hint">{t("favorites.emptyCardsHint")}</p>
                <div className="mt-8">
                  <GlassButton href="/bands/">{t("hero.explore")}</GlassButton>
                </div>
              </GlassPanel>
            ) : unresolved ? (
              <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
                <p className="cute-empty__title">{t("favorites.unresolved")}</p>
              </GlassPanel>
            ) : filteredCards.length === 0 ? (
              <GlassPanel className="favorites-empty cute-empty p-10 text-center">
                <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
                <p className="cute-empty__title">{t("search.noResults")}</p>
              </GlassPanel>
            ) : (
              <>
                <div className="favorites-groups">
                  {shownGroups.map(([key, group]) => {
                    const accent = group.band?.colors.primary ?? "#e9435e";
                    return (
                      <section
                        key={key}
                        className="favorites-group"
                        style={{ "--fav-accent": accent } as CSSProperties}
                      >
                        <header className="favorites-group__header">
                          {group.band ? (
                            <BandLogo band={group.band} size="sm" />
                          ) : (
                            <h3 className="favorites-group__title">{group.label}</h3>
                          )}
                          <span className="favorites-group__count">{group.items.length}</span>
                        </header>
                        {cardViewMode === "badges" ? (
                          <div className="ita-bag-board">
                            <ul className="ita-bag-grid">
                              {group.items.map((item) => {
                                const name = getCardName(item.card, locale);
                                return (
                                  <li key={item.key} className="ita-bag-cell">
                                    <button
                                      type="button"
                                      className="ita-bag-pin-btn"
                                      onClick={() => setLightbox(item)}
                                      title={name}
                                    >
                                      <span className="ita-bag-pin">
                                        <AssetImage
                                          src={item.src}
                                          alt={name}
                                          fill
                                          variant="thumb"
                                          className="object-cover"
                                        />
                                        <span className="ita-bag-pin__sheen" aria-hidden />
                                      </span>
                                      <span className="ita-bag-pin__label">{name}</span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ) : (
                          <ul className="card-gallery-grid">
                            {group.items.map((item, i) => (
                              <CardGalleryItem
                                key={item.key}
                                item={item}
                                index={i}
                                themeColor={accent}
                                highlight={false}
                                onClick={() => setLightbox(item)}
                              />
                            ))}
                          </ul>
                        )}
                      </section>
                    );
                  })}
                </div>

                {visible < filteredCards.length && (
                  <div className="mt-12 flex justify-center">
                    <GlassButton variant="ghost" onClick={() => setVisible(visible + 24)}>
                      {t("card.loadMore")}
                    </GlassButton>
                  </div>
                )}
              </>
            )
          ) : songsError ? (
            <GlassPanel className="favorites-empty cute-empty p-10 text-center">
              <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
              <p className="cute-empty__title">{t("music.loadError")}</p>
            </GlassPanel>
          ) : songsLoading ? (
            <GlassPanel className="favorites-empty p-10 text-center">
              <div className="cute-loader" aria-hidden>
                <span />
                <span />
                <span />
              </div>
            </GlassPanel>
          ) : favoriteIds.length === 0 ? (
            <GlassPanel className="favorites-empty cute-empty p-10 text-center">
              <div className="cute-empty__doodle cute-empty__doodle--heart" aria-hidden />
              <p className="cute-empty__title">{t("favorites.emptySongs")}</p>
              <p className="cute-empty__hint">{t("favorites.emptySongsHint")}</p>
              <div className="mt-8">
                <GlassButton href="/music/">{t("nav.music")}</GlassButton>
              </div>
            </GlassPanel>
          ) : filteredSongs.length === 0 ? (
            <GlassPanel className="favorites-empty cute-empty p-10 text-center">
              <div className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
              <p className="cute-empty__title">{t("search.noResults")}</p>
            </GlassPanel>
          ) : (
            <>
              <div className="favorites-song-list" role="list">
                {shownSongs.map((song, index) => {
                  const band = resolveSongBand(song);
                  const color = band?.colors.primary ?? "#e9435e";
                  const title = getSongTitle(song, locale);
                  const alt = getSongAltTitle(song, locale);
                  const isCurrent = current?.id === song.id;
                  const isPlaying = isCurrent && playing;
                  const liked = isSongFavorite(song.id);
                  return (
                    <article
                      key={song.id}
                      role="listitem"
                      className={cn("favorites-song-row", isCurrent && "is-current")}
                      style={{ ["--jacket-color" as string]: color }}
                    >
                      <button
                        type="button"
                        className="favorites-song-row__main"
                        onClick={() => playSong(song, filteredSongs)}
                        aria-label={`${isPlaying ? t("music.pause") : t("music.play")} ${title}`}
                      >
                        <span className="favorites-song-row__index">
                          {isPlaying ? "♪" : index + 1}
                        </span>
                        <span className="favorites-song-row__art">
                          <SongJacketImage song={song} alt={title} priority={index < 6} />
                        </span>
                        <span className="favorites-song-row__meta">
                          <strong>{title}</strong>
                          <em>
                            {[band ? getBandName(band, locale) : null, alt]
                              .filter(Boolean)
                              .join(" · ")}
                          </em>
                        </span>
                        <span className="favorites-song-row__len">
                          {song.length ? formatSongTime(song.length) : "—"}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={cn("music-jacket__btn music-jacket__btn--heart", liked && "is-active")}
                        onClick={() => toggleSongFavorite(song.id)}
                        aria-pressed={liked}
                        aria-label={liked ? t("music.unfavorite") : t("music.favorite")}
                      >
                        {liked ? "♥" : "♡"}
                      </button>
                    </article>
                  );
                })}
              </div>
              {visible < filteredSongs.length ? (
                <div className="mt-10 flex justify-center">
                  <GlassButton variant="ghost" onClick={() => setVisible(visible + 24)}>
                    {t("music.loadMore")}
                  </GlassButton>
                </div>
              ) : (
                <div className="mt-8 flex justify-center">
                  <GlassButton href="/music/?fav=1" variant="ghost">
                    {t("favorites.openMusicFav")}
                  </GlassButton>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CardDetailModal
        item={lightbox}
        items={tab === "owned" ? ownedDisplays : tab === "wishlist" ? wishlistDisplays : filteredCards}
        onSelectItem={setLightbox}
        onClose={() => setLightbox(null)}
        themeColor={detailAccent}
      />
    </>
  );
}
