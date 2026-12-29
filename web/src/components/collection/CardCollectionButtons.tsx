"use client";

import { useCollection } from "@/components/collection/CollectionProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export function CardCollectionButtons({
  cardId,
  mode = "compact",
  className,
}: {
  cardId: string;
  mode?: "compact" | "labeled";
  className?: string;
}) {
  const { locale } = useLocale();
  const { isOwned, isWishlisted, toggleOwned, toggleWishlist } = useCollection();
  const owned = isOwned(cardId);
  const wished = isWishlisted(cardId);

  const ownedLabel =
    locale === "en"
      ? owned ? "Owned" : "Mark Owned"
      : locale === "ja"
        ? owned ? "所持済み" : "所持にする"
        : owned ? "已拥有" : "标记已拥有";

  const wishLabel =
    locale === "en"
      ? wished ? "Wishlisted" : "Wishlist"
      : locale === "ja"
        ? wished ? "欲しいもの" : "欲しい"
        : wished ? "已加心愿单" : "心愿单";

  return (
    <div
      className={cn(
        mode === "compact" ? "card-collection-dock" : "card-collection-bar",
        className
      )}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <button
        type="button"
        className={cn(
          mode === "compact" ? "card-collection-icon-btn" : "card-collection-pill-btn",
          "card-collection-btn--owned",
          owned && "is-active"
        )}
        aria-label={ownedLabel}
        title={ownedLabel}
        aria-pressed={owned}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          toggleOwned(cardId);
        }}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden>
          <circle cx="10" cy="10" r="7.8" stroke="currentColor" strokeWidth="1.8" />
          <path
            d="M6.5 10.2l2.3 2.3 4.8-4.9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {mode === "labeled" ? <span>{ownedLabel}</span> : null}
      </button>

      <button
        type="button"
        className={cn(
          mode === "compact" ? "card-collection-icon-btn" : "card-collection-pill-btn",
          "card-collection-btn--wish",
          wished && "is-active"
        )}
        aria-label={wishLabel}
        title={wishLabel}
        aria-pressed={wished}
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          toggleWishlist(cardId);
        }}
      >
        <svg viewBox="0 0 20 20" fill={wished ? "currentColor" : "none"} aria-hidden>
          <path
            d="M10 2.6l2.3 4.7 5.2.7-3.8 3.6.9 5.2L10 14.3 5.4 16.8l.9-5.2L2.5 8l5.2-.7L10 2.6Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
        {mode === "labeled" ? <span>{wishLabel}</span> : null}
      </button>
    </div>
  );
}
