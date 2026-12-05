"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { BandLogo } from "@/components/ui/BandLogo";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import {
  BAND_FILTER_IDS,
  CARD_ATTRIBUTES,
  CARD_KINDS,
  CARD_STARS,
  EMPTY_CARD_FILTERS,
  collectFilterYears,
  isEmptyFilters,
  type BandFilterId,
  type CardAttribute,
  type CardFilterState,
  type CardKind,
  type CardSortKey,
  type CardVariantFilter,
} from "@/lib/card-filters";
import { ATTR_COLORS } from "@/lib/card-attrs";
import type { CardData, CharacterSummary } from "@/lib/data-types";
import { BAND_THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function FilterChip({
  active,
  label,
  onClick,
  accent,
  dot,
  children,
}: {
  active: boolean;
  label?: string;
  onClick: () => void;
  accent: string;
  dot?: string;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cn("card-filter-chip", active && "card-filter-chip--active", children && "card-filter-chip--logo")}
      style={
        {
          "--chip-accent": accent,
          ...(active
            ? {
                borderColor: `${accent}80`,
                background: `${accent}1a`,
              }
            : undefined),
        } as CSSProperties
      }
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
    >
      {dot ? <span className="card-filter-chip__dot" style={{ background: dot }} aria-hidden /> : null}
      {children ?? label}
    </button>
  );
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card-filter-group">
      <p className="card-filter-group-title">{title}</p>
      <div className="card-filter-chip-row">{children}</div>
    </div>
  );
}

export function CardFilterBar({
  cards,
  filters,
  onChange,
  members = [],
  themeColor = "#e9435e",
  resultCount,
  totalCount,
  sortKey = "default",
  onSortChange,
  variantFilter = "all",
  onVariantFilterChange,
}: {
  cards: CardData[];
  filters: CardFilterState;
  onChange: (filters: CardFilterState) => void;
  members?: CharacterSummary[];
  themeColor?: string;
  resultCount: number;
  totalCount: number;
  sortKey?: CardSortKey;
  onSortChange?: (sort: CardSortKey) => void;
  variantFilter?: CardVariantFilter;
  onVariantFilterChange?: (variant: CardVariantFilter) => void;
}) {
  const { t, locale } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const years = useMemo(() => collectFilterYears(cards), [cards]);

  const bandsInCards = useMemo(() => {
    const set = new Set<string>();
    for (const card of cards) {
      if (card.band) set.add(card.band);
    }
    return BAND_FILTER_IDS.filter((b) => set.has(b));
  }, [cards]);

  const membersInCards = useMemo(() => {
    const ids = new Set<number>();
    for (const card of cards) {
      if (card.character_id) ids.add(card.character_id);
    }
    const fromCards = members.filter((m) => ids.has(m.id));
    if (fromCards.length) return fromCards;
    return members;
  }, [cards, members]);

  const showBand = bandsInCards.length > 1;
  const showMember = membersInCards.length > 1;
  const bandTheme = (bandId: BandFilterId) => BAND_THEMES.find((b) => b.id === bandId);
  const attributeLabel = (attr: CardAttribute) => t(`filter.attr.${attr}`);
  const kindLabel = (kind: CardKind) => t(`filter.kind.${kind}`);
  const activeCount =
    filters.bands.length +
    filters.members.length +
    filters.stars.length +
    filters.attributes.length +
    filters.kinds.length +
    filters.years.length;

  const variantLabels: Record<CardVariantFilter, string> =
    locale === "ja"
      ? { all: "すべて", trained: "特訓後", untrained: "特訓前" }
      : locale === "en"
        ? { all: "All", trained: "Trained", untrained: "Untrained" }
        : { all: "全部状态", trained: "仅特训后", untrained: "仅特训前" };

  const sortLabels: Record<CardSortKey, string> =
    locale === "ja"
      ? {
          default: "デフォルト順",
          newest: "新しい順",
          oldest: "古い順",
          "rarity-desc": "レア度 高い順",
          "rarity-asc": "レア度 低い順",
        }
      : locale === "en"
        ? {
            default: "Default order",
            newest: "Newest first",
            oldest: "Oldest first",
            "rarity-desc": "Rarity: High → Low",
            "rarity-asc": "Rarity: Low → High",
          }
        : {
            default: "默认排序",
            newest: "最新实装",
            oldest: "最早实装",
            "rarity-desc": "稀有度 高→低",
            "rarity-asc": "稀有度 低→高",
          };

  const activeTags = useMemo(() => {
    const tags: Array<{ key: string; label: string; onRemove: () => void }> = [];
    for (const b of filters.bands) {
      const theme = bandTheme(b);
      tags.push({
        key: `band-${b}`,
        label: theme ? getBandName(theme, locale) : b,
        onRemove: () => onChange({ ...filters, bands: filters.bands.filter((v) => v !== b) }),
      });
    }
    for (const mId of filters.members) {
      const member = membersInCards.find((m) => m.id === mId);
      tags.push({
        key: `member-${mId}`,
        label: member ? getCharacterName(member, locale) : `#${mId}`,
        onRemove: () => onChange({ ...filters, members: filters.members.filter((v) => v !== mId) }),
      });
    }
    for (const s of filters.stars) {
      tags.push({
        key: `star-${s}`,
        label: `${s}★`,
        onRemove: () => onChange({ ...filters, stars: filters.stars.filter((v) => v !== s) }),
      });
    }
    for (const a of filters.attributes) {
      tags.push({
        key: `attr-${a}`,
        label: t(`filter.attr.${a}`),
        onRemove: () => onChange({ ...filters, attributes: filters.attributes.filter((v) => v !== a) }),
      });
    }
    for (const k of filters.kinds) {
      tags.push({
        key: `kind-${k}`,
        label: t(`filter.kind.${k}`),
        onRemove: () => onChange({ ...filters, kinds: filters.kinds.filter((v) => v !== k) }),
      });
    }
    for (const y of filters.years) {
      tags.push({
        key: `year-${y}`,
        label: String(y),
        onRemove: () => onChange({ ...filters, years: filters.years.filter((v) => v !== y) }),
      });
    }
    return tags;
  }, [filters, locale, membersInCards, onChange, t]);

  return (
    <GlassPanel className="card-filter-bar mb-10">
      <div className="card-filter-bar-head">
        <div>
          <p className="card-filter-bar-eyebrow">{t("filter.title")}</p>
          <p className="card-filter-bar-count">
            {t("filter.resultCount")
              .replace("{shown}", String(resultCount))
              .replace("{total}", String(totalCount))}
          </p>
        </div>
        <div className="card-filter-bar-actions">
          {onVariantFilterChange ? (
            <div
              className="card-filter-segmented"
              role="group"
              aria-label={locale === "ja" ? "特訓状態" : locale === "en" ? "Training state" : "特训状态"}
            >
              {(["all", "trained", "untrained"] as CardVariantFilter[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={cn("card-filter-segmented__btn", variantFilter === mode && "is-active")}
                  aria-pressed={variantFilter === mode}
                  onClick={() => onVariantFilterChange(mode)}
                >
                  {variantLabels[mode]}
                </button>
              ))}
            </div>
          ) : null}

          {onSortChange ? (
            <label className="card-filter-sort-wrap">
              <span className="sr-only">
                {locale === "ja" ? "並び替え" : locale === "en" ? "Sort cards" : "排序方式"}
              </span>
              <select
                className="card-filter-sort-select"
                value={sortKey}
                onChange={(e) => onSortChange(e.target.value as CardSortKey)}
              >
                {(Object.keys(sortLabels) as CardSortKey[]).map((key) => (
                  <option key={key} value={key}>
                    {sortLabels[key]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <button
            type="button"
            className="card-filter-toggle"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? t("filter.collapse") : t("filter.expand")}
            {activeCount > 0 ? <span className="card-filter-toggle__count">{activeCount}</span> : null}
          </button>
          {(!isEmptyFilters(filters) || variantFilter !== "all" || sortKey !== "default") && (
            <GlassButton
              variant="ghost"
              className="card-filter-clear"
              onClick={() => {
                onChange(EMPTY_CARD_FILTERS);
                onVariantFilterChange?.("all");
                onSortChange?.("default");
              }}
            >
              {t("filter.clearAll")}
            </GlassButton>
          )}
        </div>
      </div>

      {activeTags.length > 0 ? (
        <div className="card-filter-active-strip" aria-label={t("filter.title")}>
          {activeTags.map((tag) => (
            <button
              key={tag.key}
              type="button"
              className="card-filter-active-tag"
              onClick={tag.onRemove}
              aria-label={`${t("search.clear")} ${tag.label}`}
            >
              <span>{tag.label}</span>
              <svg viewBox="0 0 16 16" className="card-filter-active-tag__x" fill="none" aria-hidden>
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          ))}
        </div>
      ) : null}

      <div className={cn("card-filter-groups", expanded && "card-filter-groups--expanded")}>
        {showBand && (
          <FilterGroup title={t("filter.band")}>
            {bandsInCards.map((band) => {
              const theme = bandTheme(band);
              return (
                <FilterChip
                  key={band}
                  label={theme ? getBandName(theme, locale) : band}
                  active={filters.bands.includes(band)}
                  accent={theme?.colors.primary ?? themeColor}
                  onClick={() => onChange({ ...filters, bands: toggle(filters.bands, band) })}
                >
                  {theme ? <BandLogo band={theme} size="sm" /> : band}
                </FilterChip>
              );
            })}
          </FilterGroup>
        )}

        {showMember && (
          <FilterGroup title={t("filter.member")}>
            {membersInCards.map((member) => (
              <FilterChip
                key={member.id}
                label={getCharacterName(member, locale)}
                active={filters.members.includes(member.id)}
                accent={themeColor}
                onClick={() => onChange({ ...filters, members: toggle(filters.members, member.id) })}
              />
            ))}
          </FilterGroup>
        )}

        <FilterGroup title={t("filter.stars")}>
          {CARD_STARS.map((star) => (
            <FilterChip
              key={star}
              label={`${star}★`}
              active={filters.stars.includes(star)}
              accent={themeColor}
              onClick={() => onChange({ ...filters, stars: toggle(filters.stars, star) })}
            />
          ))}
        </FilterGroup>

        <FilterGroup title={t("filter.attributeGroup")}>
          {CARD_ATTRIBUTES.map((attr) => (
            <FilterChip
              key={attr}
              label={attributeLabel(attr)}
              active={filters.attributes.includes(attr)}
              accent={ATTR_COLORS[attr]}
              dot={ATTR_COLORS[attr]}
              onClick={() => onChange({ ...filters, attributes: toggle(filters.attributes, attr) })}
            />
          ))}
        </FilterGroup>

        <div className="card-filter-more">
          <FilterGroup title={t("filter.kindGroup")}>
            {CARD_KINDS.map((kind) => (
              <FilterChip
                key={kind}
                label={kindLabel(kind)}
                active={filters.kinds.includes(kind)}
                accent={themeColor}
                onClick={() => onChange({ ...filters, kinds: toggle(filters.kinds, kind) })}
              />
            ))}
          </FilterGroup>

          {years.length > 0 && (
            <FilterGroup title={t("filter.year")}>
              {years.map((year) => (
                <FilterChip
                  key={year}
                  label={String(year)}
                  active={filters.years.includes(year)}
                  accent={themeColor}
                  onClick={() => onChange({ ...filters, years: toggle(filters.years, year) })}
                />
              ))}
            </FilterGroup>
          )}
        </div>
      </div>
    </GlassPanel>
  );
}
