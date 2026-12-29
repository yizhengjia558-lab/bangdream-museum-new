"use client";

import Link from "next/link";
import { useCollection } from "@/components/collection/CollectionProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";

export function CollectionProgressBar({
  cards,
  accent,
  scopeLabel,
}: {
  cards: ReadonlyArray<{ id: string }>;
  accent: string;
  scopeLabel: string;
}) {
  const { locale } = useLocale();
  const { getStats } = useCollection();
  const stats = getStats(cards);

  if (stats.total === 0) return null;

  return (
    <div
      className="collection-progress-card"
      style={{ ["--progress-accent" as string]: accent }}
    >
      <div className="collection-progress-card__head">
        <div className="collection-progress-card__title-wrap">
          <span className="collection-progress-card__dot" aria-hidden />
          <strong className="collection-progress-card__title">{scopeLabel}</strong>
        </div>

        <div className="collection-progress-card__metrics">
          <span className="collection-progress-card__owned">
            {locale === "en" ? "Owned" : locale === "ja" ? "所持" : "已拥有"}{" "}
            <b>{stats.owned}</b> / {stats.total}
            <em className="collection-progress-card__pct">({stats.percent}%)</em>
          </span>
          {stats.wishlist > 0 ? (
            <span className="collection-progress-card__wish">
              ★ {locale === "en" ? "Wishlist" : locale === "ja" ? "欲しい" : "心愿单"}{" "}
              <b>{stats.wishlist}</b>
            </span>
          ) : null}
          <Link href="/favorites/" className="collection-progress-card__link">
            {locale === "en" ? "Manage →" : locale === "ja" ? "図鑑を見る →" : "我的图鉴 →"}
          </Link>
        </div>
      </div>

      <div
        className="collection-progress-card__track"
        role="progressbar"
        aria-valuenow={stats.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={scopeLabel}
      >
        <div
          className="collection-progress-card__fill"
          style={{ width: `${Math.min(100, Math.max(0, stats.percent))}%` }}
        />
      </div>
    </div>
  );
}
