"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { AssetImage } from "@/components/ui/AssetImage";
import { BandLogo } from "@/components/ui/BandLogo";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBandName, getBandSlogan } from "@/lib/i18n/display";
import type { HeroBannerSlide } from "@/lib/hero-banner";

const INTERVAL_MS = 6500;

export function HeroBannerCarousel({
  slides,
  museumTitle,
  museumSubtitle,
}: {
  slides: HeroBannerSlide[];
  museumTitle?: string;
  museumSubtitle?: string;
}) {
  const { t, locale } = useLocale();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [randomCovers, setRandomCovers] = useState<Record<string, string>>({});

  useEffect(() => {
    const picked: Record<string, string> = {};
    for (const s of slides) {
      const list = s.coverCandidates?.length ? s.coverCandidates : s.coverImage ? [s.coverImage] : [];
      if (list.length) {
        picked[s.band.slug] = list[Math.floor(Math.random() * list.length)] ?? list[0];
      }
    }
    const raf = window.requestAnimationFrame(() => setRandomCovers(picked));
    return () => window.cancelAnimationFrame(raf);
  }, [slides]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (!slides.length) return null;

  const slide = slides[index % slides.length];
  const activeCover = randomCovers[slide.band.slug] || slide.coverImage;

  return (
    <section
      className={`stage-hero${paused ? " stage-hero--paused" : ""}`}
      aria-label={t("hero.featuredCards")}
      style={
        {
          "--band-color": slide.band.colors.primary,
          "--hero-interval": `${INTERVAL_MS}ms`,
        } as CSSProperties
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div key={slide.band.slug} className="stage-hero__slide">
        <div className="stage-hero__art-layer">
          {activeCover ? (
            <AssetImage
              src={activeCover}
              alt=""
              fill
              variant="full"
              progressive
              className="stage-hero__art-img"
              priority={index === 0}
            />
          ) : (
            <div className="h-full w-full" style={{ background: slide.band.colors.gradient }} />
          )}
        </div>
        <div className="stage-hero__scrim" aria-hidden />

        <div className="stage-hero__inner">
          <div className="stage-hero__editorial">
            <div className="stage-hero__logo-plate">
              <BandLogo band={slide.band} size="md" showPattern />
            </div>
            <h2 className="sr-only">{getBandName(slide.band, locale)}</h2>

            {museumTitle ? <h1 className="stage-hero__title">{museumTitle}</h1> : null}

            <p className="stage-hero__slogan">
              {museumSubtitle || getBandSlogan(slide.band, locale)}
            </p>

            <div className="stage-hero__actions">
              <Link href={slide.href} className="stage-hero__cta stage-hero__cta--primary">
                <span>{t("bands.enterBand")}</span>
              </Link>
              <Link href="/bands/" className="stage-hero__cta stage-hero__cta--hardware">
                <span>{t("hero.explore")}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div
        className="stage-hero__deck"
        role="tablist"
        aria-label={t("hero.featuredCards")}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            setIndex((i) => (i + 1) % slides.length);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            setIndex((i) => (i - 1 + slides.length) % slides.length);
          }
        }}
      >
        <div className="stage-hero__deck-inner">
          {slides.map((s, i) => {
            const active = i === index;
            return (
              <button
                key={s.band.slug}
                type="button"
                role="tab"
                aria-selected={active}
                style={{ "--channel-color": s.band.colors.primary } as CSSProperties}
                className={`stage-hero__channel${active ? " stage-hero__channel--active" : ""}`}
                onClick={() => setIndex(i)}
              >
                <span className="stage-hero__channel-dot" aria-hidden />
                <span className="stage-hero__channel-name">{getBandName(s.band, locale)}</span>
                {active ? <span key={index} className="stage-hero__channel-progress" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
