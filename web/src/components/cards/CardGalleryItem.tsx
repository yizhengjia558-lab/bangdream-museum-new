"use client";

import { AssetImage } from "@/components/ui/AssetImage";
import { CardCornerBadges } from "@/components/cards/CardCornerBadges";
import { CardFavoriteButton } from "@/components/cards/CardFavoriteButton";
import { CardCollectionButtons } from "@/components/collection/CardCollectionButtons";
import { CardTile } from "@/components/cards/CardTile";
import { CardVariantBadge } from "@/components/cards/CardVariantBadge";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardName, getCardRarityLabel } from "@/lib/i18n/display";
import { getCardStarCount } from "@/lib/card-attrs";
import type { CardDisplayItem } from "@/lib/cards";
import { cn } from "@/lib/utils";

export function CardGalleryItem({
  item,
  index,
  themeColor,
  highlight,
  onClick,
  disableAnchorId = false,
}: {
  item: CardDisplayItem;
  index: number;
  themeColor: string;
  highlight: boolean;
  onClick: () => void;
  disableAnchorId?: boolean;
}) {
  const { locale, t } = useLocale();
  const rarityLabel = getCardRarityLabel(item.card, locale);
  const cardName = getCardName(item.card, locale);
  const isKirafes = item.card.card_kind === "kirafes";
  const stars = getCardStarCount(item.card);

  return (
    <li
      id={disableAnchorId ? undefined : `card-tile-${item.key}`}
      className={cn(
        "card-gallery-item scroll-mt-28 card-gallery-item--static",
        highlight && "card-gallery-item--highlight",
        isKirafes && "card-gallery-item--kirafes"
      )}
      style={{ animationDelay: `${(index % 12) * 30}ms` }}
    >
      <CardTile
        className={cn(
          "card-tile--uniform card-tile--interactive h-full",
          isKirafes
            ? "card-tile--kirafes-holo"
            : stars >= 5
              ? "card-tile--holo-5"
              : stars === 4
                ? "card-tile--holo-4"
                : undefined
        )}
        onClick={onClick}
      >
        <CardFavoriteButton displayKey={item.key} card={item.card} variant={item.variant} />
        <CardCollectionButtons cardId={item.card.id} mode="compact" />
        <CardVariantBadge variant={item.variant} />
        {isKirafes ? (
          <span className="card-kirafes-badge" title={t("filter.kind.kirafes")}>
            {t("filter.kind.kirafes")}
          </span>
        ) : null}

        <div className="card-image-wrap card-image-wrap--landscape relative aspect-[4/3]">
          <AssetImage
            src={item.src}
            alt={cardName}
            fill
            variant="mobile"
            className="card-image object-cover"
          />
        </div>

        <div className="card-caption card-caption--uniform">
          <CardCornerBadges card={item.card} variant={item.variant} compact />
          <p className="card-caption-rarity" style={{ color: themeColor }}>
            {rarityLabel}
          </p>
          <div className="card-caption-name-box">
            <p className="fit-text card-caption-name">{cardName}</p>
          </div>
        </div>
      </CardTile>
    </li>
  );
}
