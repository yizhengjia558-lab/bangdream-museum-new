import {
  getAllSiteCards,
  getCharactersByBand,
  getHeroRiverCards,
  getHomeBandsData,
  getRecentCards,
} from "@/lib/data-server";
import { getHomePulseData } from "@/lib/home-pulse";
import { HeroMainVisual } from "@/components/home/HeroMainVisual";
import { HomeNewCardsSection } from "@/components/home/HomeNewCardsSection";
import { HomePulseSection } from "@/components/home/HomePulseSection";
import { HomeBandsSection } from "@/components/home/HomeBandsSection";
import { BAND_THEMES } from "@/lib/themes";
import { getCardStarCount } from "@/lib/card-attrs";
import type { HeroBannerSlide } from "@/lib/hero-banner";

export default function HomePage() {
  const riverCards = getHeroRiverCards();
  const homeBands = getHomeBandsData();
  const recent = getRecentCards(12);
  const pulse = getHomePulseData();
  const allCards = getAllSiteCards();

  // Build one best high-res trained card image per member for random hero selection
  const bestCardByChar = new Map<number, { src: string; score: number }>();
  for (const card of allCards) {
    if (card.character_id == null) continue;
    const src = card.trained_file || card.trained_image || card.untrained_file || card.untrained_image;
    if (!src) continue;
    const stars = getCardStarCount(card);
    const hasTrained = Boolean(card.trained_file || card.trained_image);
    const score = stars * 10 + (hasTrained ? 5 : 0);
    const prev = bestCardByChar.get(card.character_id);
    if (!prev || score >= prev.score) {
      bestCardByChar.set(card.character_id, { src, score });
    }
  }

  const bannerSlides: HeroBannerSlide[] = homeBands.flatMap((entry) => {
    const band = BAND_THEMES.find((theme) => theme.slug === entry.slug);
    if (!band) return [];
    const members = getCharactersByBand(band.folder);
    const candidates = Array.from(
      new Set(
        members
          .map((m) => bestCardByChar.get(m.id)?.src || m.portrait || m.standing)
          .filter((s): s is string => Boolean(s))
      )
    );
    const coverImage = candidates[0] || entry.coverImage;
    return [
      {
        band,
        coverImage,
        coverCandidates: candidates.length ? candidates : coverImage ? [coverImage] : [],
        href: `/bands/${band.slug}/`,
      },
    ];
  });

  return (
    <div className="museum-page home-page">
      <HeroMainVisual riverCards={riverCards} bannerSlides={bannerSlides} />
      <HomePulseSection pulse={pulse} />
      <HomeNewCardsSection recent={recent} />
      <HomeBandsSection bands={homeBands} />
    </div>
  );
}
