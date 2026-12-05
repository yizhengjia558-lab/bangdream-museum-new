"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { AssetImage } from "@/components/ui/AssetImage";
import { BandLogo } from "@/components/ui/BandLogo";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBandName, getBandSlogan } from "@/lib/i18n/display";
import type { HomeBandEntry } from "@/lib/data-types";
import { BAND_THEMES, MAIN_BAND_THEMES, OTHER_BAND_THEMES } from "@/lib/themes";

export function HomeBandsSection({ bands }: { bands: HomeBandEntry[] }) {
  const { t } = useLocale();

  const bySlug = new Map(bands.map((entry) => [entry.slug, entry]));
  const mainEntries = MAIN_BAND_THEMES.map((b) => bySlug.get(b.slug)).filter(Boolean) as HomeBandEntry[];
  const otherEntries = OTHER_BAND_THEMES.map((b) => bySlug.get(b.slug)).filter(Boolean) as HomeBandEntry[];

  return (
    <section className="home-bands-section home-bands-section--console relative page-section pt-10 pb-16 lg:pt-12 lg:pb-24">
      <div className="relative page-container">
        <header className="stage-chapter-header">
          <h2 className="section-display">{t("home.sectionTitle")}</h2>
          <p className="hero-tagline max-w-2xl">{t("home.sectionTagline")}</p>
        </header>

        <div className="flex flex-col gap-10 lg:gap-14">
          {mainEntries.map((entry, i) => {
            const band = BAND_THEMES.find((theme) => theme.slug === entry.slug);
            if (!band) return null;
            return (
              <HomeBandCard
                key={entry.slug}
                band={band}
                representative={entry.representative}
                coverImage={entry.coverImage}
                memberCount={entry.memberCount}
                cardCount={entry.cardCount}
                index={i}
              />
            );
          })}
        </div>

        {otherEntries.length > 0 ? (
          <div className="mt-16 lg:mt-24">
            <header className="stage-chapter-header">
              <h2 className="section-display">{t("home.otherSectionTitle")}</h2>
              <p className="hero-tagline max-w-2xl">{t("home.otherSectionTagline")}</p>
            </header>

            <div className="flex flex-col gap-10 lg:gap-14">
              {otherEntries.map((entry, i) => {
                const band = BAND_THEMES.find((theme) => theme.slug === entry.slug);
                if (!band) return null;
                return (
                  <HomeBandCard
                    key={entry.slug}
                    band={band}
                    representative={entry.representative}
                    coverImage={entry.coverImage}
                    memberCount={entry.memberCount}
                    cardCount={entry.cardCount}
                    index={mainEntries.length + i}
                  />
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function HomeBandCard({
  band,
  representative,
  coverImage,
  memberCount,
  cardCount,
  index,
}: {
  band: (typeof BAND_THEMES)[number];
  representative: HomeBandEntry["representative"];
  coverImage: string;
  memberCount: number;
  cardCount: number;
  index: number;
}) {
  const href = `/bands/${band.slug}/`;
  const { t, locale } = useLocale();
  const bandName = getBandName(band, locale);
  const slogan = getBandSlogan(band, locale);
  const isFlipped = index % 2 === 1;

  return (
    <Link href={href} className="group block">
      <article
        className={`stage-chapter-card${isFlipped ? " stage-chapter-card--flip" : ""}`}
        style={
          {
            "--band-color": band.colors.primary,
            contentVisibility: index > 0 ? "auto" : undefined,
            containIntrinsicSize: index > 0 ? "auto 560px" : undefined,
          } as CSSProperties
        }
      >
        <div className="band-showcase-bg absolute inset-0 overflow-hidden opacity-25">
          {coverImage ? (
            <AssetImage
              src={coverImage}
              alt=""
              fill
              variant="mobile"
              priority={index < 1}
              className="band-showcase-bg-img object-cover object-center"
            />
          ) : (
            <div className="h-full w-full" style={{ background: band.colors.gradient }} />
          )}
        </div>

        <div className="stage-chapter-card__bg-scrim" aria-hidden />

        <div className="stage-chapter-card__grid">
          <div className="stage-chapter-card__art-col">
            {representative?.portrait || representative?.standing ? (
              <div className="stage-chapter-card__frame">
                <AssetImage
                  src={representative.portrait || representative.standing}
                  alt={band.name}
                  fill
                  variant="full"
                  progressive
                  className="card-image object-cover object-center"
                  priority={index < 1}
                />
              </div>
            ) : null}
          </div>

          <div className="stage-chapter-card__spec-col">
            <div className="stage-chapter-card__spec-inner">
              <div className="stage-chapter-card__logo-badge">
                <BandLogo band={band} size="md" showPattern />
              </div>

              <h2 className="sr-only">{bandName}</h2>

              <p className="stage-chapter-card__slogan">&ldquo;{slogan}&rdquo;</p>

              <div className="stage-chapter-card__metrics">
                <div className="stage-chapter-card__metric">
                  <p className="stage-chapter-card__metric-label">{t("common.members")}</p>
                  <p className="stage-chapter-card__metric-val">{memberCount}</p>
                </div>
                <div className="stage-chapter-card__metric">
                  <p className="stage-chapter-card__metric-label">{t("common.cards")}</p>
                  <p className="stage-chapter-card__metric-val">{cardCount}</p>
                </div>
              </div>

              <span className="stage-chapter-card__cta pointer-events-none">{t("bands.enterBand")}</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
