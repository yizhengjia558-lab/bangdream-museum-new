"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { CardFilterBar } from "@/components/cards/CardFilterBar";
import { CardGalleryItem } from "@/components/cards/CardGalleryItem";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
import { useCollection } from "@/components/collection/CollectionProvider";
import { useGlobalSearch } from "@/components/search/GlobalSearchProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import {
  EMPTY_CARD_FILTERS,
  filterCards,
  sortCards,
  type CardFilterState,
  type CardSortKey,
  type CardVariantFilter,
} from "@/lib/card-filters";
import { buildMemberMap, filterCardsBySearch } from "@/lib/card-search";
import { expandCardDisplays, type CardDisplayItem } from "@/lib/cards";
import type { CardData, CharacterSummary } from "@/lib/data-types";

interface CardGalleryProps {
  cards: CardData[];
  themeColor?: string;
  visible?: number;
  onVisibleChange?: (visible: number) => void;
  highlightKey?: string | null;
  members?: CharacterSummary[];
  showFilters?: boolean;
}

export function CardGallery({
  cards,
  themeColor = "#e9435e",
  visible: controlledVisible,
  onVisibleChange,
  highlightKey = null,
  members = [],
  showFilters = true,
}: CardGalleryProps) {
  const { t, locale } = useLocale();
  const { query, hasQuery } = useGlobalSearch();
  const { isOwned, isWishlisted, getStats } = useCollection();
  const [filters, setFilters] = useState<CardFilterState>(EMPTY_CARD_FILTERS);
  const [collectionFilter, setCollectionFilter] = useState<"all" | "owned" | "unowned" | "wishlist">("all");
  const [sortKey, setSortKey] = useState<CardSortKey>("default");
  const [variantFilter, setVariantFilter] = useState<CardVariantFilter>("all");
  const [internalVisible, setInternalVisible] = useState(16);
  const [lightbox, setLightbox] = useState<CardDisplayItem | null>(null);

  const visible = controlledVisible ?? internalVisible;
  const setVisible = onVisibleChange ?? setInternalVisible;

  const memberMap = useMemo(() => buildMemberMap(members), [members]);
  const colStats = useMemo(() => getStats(cards), [getStats, cards]);

  const filteredCards = useMemo(() => {
    const facetFiltered = filterCards(cards, filters);
    const colFiltered =
      collectionFilter === "all"
        ? facetFiltered
        : collectionFilter === "owned"
          ? facetFiltered.filter((c) => isOwned(c.id))
          : collectionFilter === "unowned"
            ? facetFiltered.filter((c) => !isOwned(c.id))
            : facetFiltered.filter((c) => isWishlisted(c.id));
    const searched = filterCardsBySearch(colFiltered, query, memberMap);
    return sortCards(searched, sortKey);
  }, [cards, filters, collectionFilter, isOwned, isWishlisted, query, memberMap, sortKey]);

  const displays = useMemo(() => {
    const expanded = expandCardDisplays(filteredCards);
    if (variantFilter === "all") return expanded;
    return expanded.filter((item) => item.variant === variantFilter);
  }, [filteredCards, variantFilter]);

  useEffect(() => {
    setVisible(16);
  }, [filters, collectionFilter, query, sortKey, variantFilter, setVisible]);

  const shown = displays.slice(0, visible);
  const remaining = Math.max(0, displays.length - visible);
  const loadMoreLabel =
    locale === "ja"
      ? `${t("card.loadMore")}（残り ${remaining} 枚）`
      : locale === "en"
        ? `${t("card.loadMore")} (${remaining} left)`
        : `${t("card.loadMore")}（剩余 ${remaining} 张）`;

  return (
    <>
      {showFilters && (
        <>
          <CardFilterBar
            cards={cards}
            filters={filters}
            onChange={setFilters}
            members={members}
            themeColor={themeColor}
            resultCount={filteredCards.length}
            totalCount={cards.length}
            sortKey={sortKey}
            onSortChange={setSortKey}
            variantFilter={variantFilter}
            onVariantFilterChange={setVariantFilter}
          />
          <div className="collection-filter-strip" style={{ ["--filter-accent" as string]: themeColor }}>
            {(
              [
                {
                  id: "all",
                  label: locale === "en" ? "All Cards" : locale === "ja" ? "すべて" : "全部卡面",
                  count: colStats.total,
                },
                {
                  id: "owned",
                  label: locale === "en" ? "Owned" : locale === "ja" ? "所持済み" : "已拥有",
                  count: colStats.owned,
                },
                {
                  id: "unowned",
                  label: locale === "en" ? "Unowned" : locale === "ja" ? "未所持" : "未拥有",
                  count: Math.max(0, colStats.total - colStats.owned),
                },
                {
                  id: "wishlist",
                  label: locale === "en" ? "Wishlist" : locale === "ja" ? "欲しいもの" : "心愿单",
                  count: colStats.wishlist,
                },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`collection-filter-pill${collectionFilter === pill.id ? " is-active" : ""}`}
                onClick={() => setCollectionFilter(pill.id)}
              >
                <span>{pill.label}</span>
                <b>{pill.count}</b>
              </button>
            ))}
          </div>
        </>
      )}

      {displays.length === 0 ? (
        <GlassPanel className="card-filter-empty p-10 text-center">
          <p className="text-[var(--text-secondary)]">
            {hasQuery ? t("search.noResults") : t("filter.noResults")}
          </p>
        </GlassPanel>
      ) : (
        <ul className="card-gallery-grid">
          {shown.map((item, i) => (
            <CardGalleryItem
              key={item.key}
              item={item}
              index={i}
              themeColor={themeColor}
              highlight={highlightKey === item.key}
              onClick={() => setLightbox(item)}
            />
          ))}
        </ul>
      )}

      {visible < displays.length && (
        <div className="mt-12 flex justify-center">
          <GlassButton variant="ghost" onClick={() => setVisible(visible + 16)}>
            {loadMoreLabel}
          </GlassButton>
        </div>
      )}

      <CardDetailModal
        item={lightbox}
        items={displays}
        onSelectItem={setLightbox}
        onClose={() => setLightbox(null)}
        themeColor={themeColor}
      />
    </>
  );
}
