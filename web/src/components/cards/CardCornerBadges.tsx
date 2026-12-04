"use client";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardAttrColor, getCardStarCount } from "@/lib/card-attrs";
import type { CardData } from "@/lib/data-types";
import { cn } from "@/lib/utils";

function AttrIcon({ attr }: { attr?: string | null }) {
  const key = (attr || "").toLowerCase();
  if (key === "power" || key === "powerful") {
    return (
      <svg viewBox="0 0 16 16" className="card-corner-badges__attr-svg" fill="currentColor" aria-hidden>
        <path d="M8.6 1.6c.4 2.1-.6 3.5-1.5 4.6-.7.8-1.2 1.5-1.2 2.4 0 1 .8 1.8 1.9 1.8 1.3 0 2.3-1.1 2.3-2.6 0-.6-.2-1.2-.5-1.8 1.9.9 3.2 2.7 3.2 4.9 0 2.6-2.1 4.5-4.8 4.5S3.2 13.5 3.2 10.9c0-2.5 1.7-4.5 3.4-6.3.9-.9 1.6-1.9 2-3Z" />
      </svg>
    );
  }
  if (key === "cool") {
    return (
      <svg viewBox="0 0 16 16" className="card-corner-badges__attr-svg" fill="currentColor" aria-hidden>
        <path d="M10.8 2.1A5.9 5.9 0 1 0 13.9 11a4.7 4.7 0 0 1-5.8-6.4c.5-1.1 1.5-2 2.7-2.5Z" />
      </svg>
    );
  }
  if (key === "pure") {
    return (
      <svg viewBox="0 0 16 16" className="card-corner-badges__attr-svg" fill="currentColor" aria-hidden>
        <path d="M8 7.4C6.9 5.2 7.2 2.4 8 2.4s1.1 2.8 0 5Zm0 1.2c1.1 2.2.8 5 0 5s-1.1-2.8 0-5ZM7.4 8c-2.2 1.1-5 .8-5 0s2.8-1.1 5 0Zm1.2 0c2.2-1.1 5-.8 5 0s-2.8 1.1-5 0Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="card-corner-badges__attr-svg" fill="currentColor" aria-hidden>
      <circle cx="5.8" cy="6.2" r="1.15" />
      <circle cx="10.2" cy="6.2" r="1.15" />
      <path d="M4.6 9.3c.7 1.8 2 2.6 3.4 2.6s2.7-.8 3.4-2.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CardCornerBadges({
  card,
  variant,
  className,
  compact = false,
}: {
  card: CardData;
  variant?: "untrained" | "trained";
  className?: string;
  compact?: boolean;
}) {
  const { t } = useLocale();
  const stars = getCardStarCount(card);
  const attrColor = getCardAttrColor(card.attribute);
  const kind =
    card.card_kind && card.card_kind !== "normal"
      ? t(`filter.kind.${card.card_kind}` as "filter.kind.limited")
      : null;

  if (!stars && !attrColor && !kind) return null;

  const isTrained = variant === "trained";

  return (
    <div className={cn("card-corner-badges", compact && "card-corner-badges--compact", className)} aria-hidden>
      {attrColor ? (
        <span
          className="card-corner-badges__attr card-corner-badges__attr--gbp"
          style={{ background: attrColor }}
          title={card.attribute || ""}
        >
          <AttrIcon attr={card.attribute} />
        </span>
      ) : null}
      {stars > 0 ? (
        <span
          className={cn(
            "card-corner-badges__stars card-corner-badges__stars--gbp",
            isTrained ? "card-corner-badges__stars--trained" : "card-corner-badges__stars--untrained"
          )}
        >
          {Array.from({ length: stars }, (_, i) => (
            <span key={i} className="card-corner-badges__star-glyph">
              ★
            </span>
          ))}
        </span>
      ) : null}
      {kind ? <span className="card-corner-badges__kind">{kind}</span> : null}
    </div>
  );
}
