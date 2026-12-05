"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { CardFilterBar } from "@/components/cards/CardFilterBar";
import { CardGalleryItem } from "@/components/cards/CardGalleryItem";
import { CardDetailModal } from "@/components/cards/CardDetailModal";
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
  const [filters, setFilters] = useState<CardFilterState>(EMPTY_CARD_FILTERS);
  const [sortKey, setSortKey] = useState<CardSortKey>("default");
  const [variantFilter, setVariantFilter] = useState<CardVariantFilter>("all");
  const [internalVisible, setInternalVisible] = useState(16);
  const [lightbox, setLightbox] = useState<CardDisplayItem | null>(null);

  const visible = controlledVisible ?? internalVisible;
  const setVisible = onVisibleChange ?? setInternalVisible;

  const memberMap = useMemo(() => buildMemberMap(members), [members]);

  const filteredCards = useMemo(() => {
    const facetFiltered = filterCards(cards, filters);
    const searched = filterCardsBySearch(facetFiltered, query, memberMap);
    return sortCards(searched, sortKey);
  }, [cards, filters, query, memberMap, sortKey]);

  const displays = useMemo(() => {
    const expanded = expandCardDisplays(filteredCards);
    if (variantFilter === "all") return expanded;
    return expanded.filter((item) => item.variant === variantFilter);
  }, [filteredCards, variantFilter]);

  useEffect(() => {
    setVisible(16);
  }, [filters, query, sortKey, variantFilter, setVisible]);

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
