"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { expandCardDisplays } from "@/lib/cards";
import { CharacterCardArchive } from "@/components/characters/CharacterCardArchive";
import { CollectionProgressBar } from "@/components/collection/CollectionProgressBar";
import { CardGalleryItem } from "@/components/cards/CardGalleryItem";
import { CharacterHero } from "@/components/characters/CharacterHero";
import { CharacterVoiceActorSection } from "@/components/characters/CharacterVoiceActorSection";
import { CharacterHotCards } from "@/components/characters/CharacterHotCards";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCharacterName } from "@/lib/i18n/display";
import type { CharacterData, CharacterSummary } from "@/lib/data-types";
import type { BandTheme } from "@/lib/themes";
import { assetUrl } from "@/lib/utils";

export function CharacterPageView({
  character,
  theme,
  primary,
  fallbackHref,
  bandMembers = [],
}: {
  character: CharacterData;
  theme?: BandTheme;
  primary: string;
  fallbackHref: string;
  bandMembers?: CharacterSummary[];
}) {
  const { t, locale } = useLocale();
  const displayName = getCharacterName(character, locale);
  const displays = useMemo(() => expandCardDisplays(character.cards), [character.cards]);
  const [visible, setVisible] = useState(16);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const jumpTimersRef = useRef<number[]>([]);

  const clearJumpTimers = useCallback(() => {
    jumpTimersRef.current.forEach((id) => window.clearTimeout(id));
    jumpTimersRef.current = [];
  }, []);

  useEffect(() => clearJumpTimers, [clearJumpTimers]);

  const featuredCards = character.cards.filter((c) => c.rarity.includes("4") || c.rarity.includes("5")).slice(0, 6);
  const featured = expandCardDisplays(featuredCards);

  const jumpToCard = useCallback(
    (key: string) => {
      const index = displays.findIndex((d) => d.key === key);
      if (index < 0) return;

      clearJumpTimers();
      setVisible((v) => Math.max(v, index + 1));
      setHighlightKey(key);

      const t1 = window.setTimeout(() => {
        const archiveEl = document.getElementById("character-archive");
        archiveEl?.scrollIntoView({ behavior: "smooth", block: "start" });
        const t2 = window.setTimeout(() => {
          const target =
            archiveEl?.querySelector(`[id="card-tile-${CSS.escape(key)}"]`) ??
            document.getElementById(`card-tile-${key}`);
          target?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          const t3 = window.setTimeout(() => setHighlightKey(null), 2600);
          jumpTimersRef.current.push(t3);
        }, 280);
        jumpTimersRef.current.push(t2);
      }, 80);
      jumpTimersRef.current.push(t1);
    },
    [displays, clearJumpTimers]
  );

  const jumpToCardId = useCallback(
    (cardId: string) => {
      const item = displays.find((d) => d.card.id === cardId);
      if (item) jumpToCard(item.key);
    },
    [displays, jumpToCard]
  );

  const openFilters = useCallback(() => {
    document.getElementById("character-archive")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const archiveMembers = bandMembers.length ? bandMembers : [character];

  return (
    <>
      <div
        className="band-skin-backdrop band-skin-backdrop--character"
        style={
          theme
            ? { ["--band-emblem-url" as string]: `url("${assetUrl(`/icons/bands/${theme.slug}.svg`)}")` }
            : undefined
        }
        aria-hidden
      />
      <BandBackButton color={primary} fallbackHref={fallbackHref} />
      <CharacterHero
        character={character}
        theme={theme}
        cardDisplays={displays}
        onJumpToCard={jumpToCard}
        onOpenFilters={openFilters}
      />

      {character.voice_actor?.image ? (
        <CharacterVoiceActorSection voiceActor={character.voice_actor} accent={primary} />
      ) : null}

      <section className="page-section relative py-16 sm:py-20">
        <div className="relative page-container">
          <CharacterHotCards
            characterId={character.id}
            cards={character.cards}
            accent={primary}
            onJump={jumpToCardId}
          />
          <p className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-sm text-[var(--text-muted)]">
            <Link
              href={`/costumes/?character=${character.id}`}
              className="home-new-cards__cta character-costumes-cta"
              style={{ ["--cta-accent" as string]: primary }}
            >
              <span className="home-new-cards__cta-label">{t("character.costumesLink")}</span>
            </Link>
            <Link href="/championship/" className="championship-inline-link" style={{ color: primary }}>
              {t("championship.navHint")}
            </Link>
          </p>
        </div>
      </section>

      <section className="page-section relative py-20">
        <div className="relative page-container">
          <SectionHeading title={t("character.featured")} subtitle={t("character.featuredSubtitle")} />
          <ul className="card-gallery-grid card-gallery-grid--featured">
            {featured.map((item, i) => (
              <CardGalleryItem
                key={item.key}
                item={item}
                index={i}
                themeColor={primary}
                highlight={false}
                disableAnchorId
                onClick={() => jumpToCard(item.key)}
              />
            ))}
          </ul>
        </div>
      </section>

      <section
        id="character-archive"
        className="character-archive-section page-section relative scroll-mt-28 py-20"
      >
        <div className="relative page-container">
          <SectionHeading title={t("character.archive")} subtitle={t("character.archiveSubtitle")} />
          <CollectionProgressBar
            cards={character.cards}
            accent={primary}
            scopeLabel={
              locale === "en"
                ? `${displayName} Card Collection`
                : locale === "ja"
                  ? `${displayName} カード所持率`
                  : `${displayName} 个人图鉴收集度`
            }
          />
          <CharacterCardArchive
            cards={character.cards}
            themeColor={primary}
            visible={visible}
            onVisibleChange={setVisible}
            highlightKey={highlightKey}
            members={archiveMembers}
          />
        </div>
      </section>

    </>
  );
}
