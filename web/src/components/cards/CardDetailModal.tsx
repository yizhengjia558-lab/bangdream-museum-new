"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AssetImage } from "@/components/ui/AssetImage";
import { CardDetailExhibitStrip } from "@/components/cards/CardDetailExhibitStrip";
import { CardFavoriteButton } from "@/components/cards/CardFavoriteButton";
import { CardCollectionButtons } from "@/components/collection/CardCollectionButtons";
import { CardPaletteBackground } from "@/components/cards/CardPaletteBackground";
import { CardLive2DViewer } from "@/components/cards/CardLive2DViewer";
import { StoryReaderPanel } from "@/components/story/StoryReaderPanel";
import { KirafesDynamicStage } from "@/components/cards/KirafesDynamicStage";
import { useCardPalette } from "@/hooks/useCardPalette";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardName } from "@/lib/i18n/display";
import type { CardData } from "@/lib/data-types";
import {
  getCardVariantAvailability,
  getCardVariantSrc,
  type CardDisplayItem,
  type CardVariant,
} from "@/lib/cards";
import { isCommunityEnabled, recordCardView } from "@/lib/community-api";
import { getBandByFolder, getBandByName } from "@/lib/themes";
import { getCached4K, upscaleImageTo4K, type Upscaled4KResult } from "@/lib/upscale-4k";
import { assetUrl, cn } from "@/lib/utils";

type KirafesPreviewMode = "static" | "dynamic";

function displayKey(cardId: string, variant: CardVariant) {
  return `${cardId}-${variant}`;
}

function resolveCardAccent(card: CardData | null | undefined, fallback = "#e9435e") {
  if (!card) return fallback;
  const theme =
    (card.band_folder ? getBandByFolder(card.band_folder) : undefined) ??
    (card.band ? getBandByName(card.band) : undefined);
  return theme?.colors.primary ?? fallback;
}

function isTypingTarget(target: EventTarget | null) {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

function CardDetailNavButton({
  direction,
  disabled,
  onClick,
  label,
}: {
  direction: "prev" | "next";
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={cn("card-detail-nav-btn", direction === "prev" ? "card-detail-nav-btn--prev" : "card-detail-nav-btn--next")}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
    >
      <svg viewBox="0 0 20 20" className="card-detail-nav-btn__icon" fill="none" aria-hidden>
        <path
          d={direction === "prev" ? "M12.5 4.5 7 10l5.5 5.5" : "M7.5 4.5 13 10l-5.5 5.5"}
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export function CardDetailModal({
  item,
  items = [],
  onSelectItem,
  onClose,
  themeColor = "#e9435e",
}: {
  item: CardDisplayItem | null;
  items?: CardDisplayItem[];
  onSelectItem?: (item: CardDisplayItem) => void;
  onClose: () => void;
  themeColor?: string;
}) {
  const { t, locale } = useLocale();
  const [variant, setVariant] = useState<CardVariant>("untrained");
  const [fullscreen, setFullscreen] = useState(false);
  const [kirafesMode, setKirafesMode] = useState<KirafesPreviewMode>("dynamic");
  const [trainingFlash, setTrainingFlash] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [comparePos, setComparePos] = useState(50);
  const [fullscreen4K, setFullscreen4K] = useState<{ src: string; result: Upscaled4KResult } | null>(null);

  const availability = useMemo(
    () => (item ? getCardVariantAvailability(item.card) : { untrained: false, trained: false, both: false }),
    [item]
  );

  const isKirafes = item?.card.card_kind === "kirafes";
  const showKirafesDynamic = Boolean(isKirafes && kirafesMode === "dynamic");

  const effectiveVariant: CardVariant = useMemo(() => {
    if (!item) return variant;
    if (getCardVariantSrc(item.card, variant)) return variant;
    if (availability.trained) return "trained";
    if (availability.untrained) return "untrained";
    return variant;
  }, [item, variant, availability.trained, availability.untrained]);

  const activeSrc = item ? getCardVariantSrc(item.card, effectiveVariant) : "";
  const activeFullUrl = activeSrc ? assetUrl(activeSrc) : "";
  const activeKey = item ? displayKey(item.card.id, effectiveVariant) : "";
  const canRender = Boolean(item && (activeSrc || item.card.live2d_asset_bundle_name));
  const characterId = item?.card.character_id ?? 0;
  const accentColor = resolveCardAccent(item?.card, themeColor);
  const palette = useCardPalette(activeSrc, accentColor);

  useEffect(() => {
    if (!fullscreen || !activeFullUrl || showKirafesDynamic) return;
    const cached = getCached4K(activeFullUrl);
    if (cached) {
      const raf = window.requestAnimationFrame(() =>
        setFullscreen4K({ src: activeFullUrl, result: cached })
      );
      return () => window.cancelAnimationFrame(raf);
    }

    let cancelled = false;
    void upscaleImageTo4K(activeFullUrl).then((result) => {
      if (!cancelled && result) {
        setFullscreen4K({ src: activeFullUrl, result });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fullscreen, activeFullUrl, showKirafesDynamic]);

  const activeFullscreen4K = fullscreen4K?.src === activeFullUrl ? fullscreen4K.result : null;

  useEffect(() => {
    if (!item) return;
    const raf = window.requestAnimationFrame(() => {
      if (availability.both) setVariant(item.variant);
      else if (availability.trained) setVariant("trained");
      else setVariant("untrained");
      setKirafesMode(item.card.card_kind === "kirafes" ? "dynamic" : "static");
      setFullscreen(false);
      setCompareMode(false);
      setComparePos(50);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [item, availability.both, availability.trained, availability.untrained]);

  const itemCardId = item?.card.id;
  const itemCardCharId = item?.card.character_id;
  const itemCardBandFolder = item?.card.band_folder;

  useEffect(() => {
    if (!itemCardId || !isCommunityEnabled()) return;
    void recordCardView(itemCardId, {
      characterId: itemCardCharId ?? characterId,
      bandFolder: itemCardBandFolder ?? "",
    });
  }, [itemCardId, itemCardCharId, itemCardBandFolder, characterId]);

  const navIndex = useMemo(
    () => (item && items.length ? items.findIndex((entry) => entry.key === item.key) : -1),
    [item, items]
  );
  const canNavigate = items.length > 1 && navIndex >= 0 && Boolean(onSelectItem);
  const canGoPrev = canNavigate && navIndex > 0;
  const canGoNext = canNavigate && navIndex < items.length - 1;

  const goPrev = () => {
    if (canGoPrev && onSelectItem) onSelectItem(items[navIndex - 1]);
  };

  const goNext = () => {
    if (canGoNext && onSelectItem) onSelectItem(items[navIndex + 1]);
  };

  useEffect(() => {
    if (!canRender) return;
    document.body.classList.add("card-detail-open");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.classList.remove("card-detail-open");
      document.body.style.overflow = prevOverflow;
    };
  }, [canRender]);

  useEffect(() => {
    if (!canRender) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.key === "Escape") {
        if (fullscreen) setFullscreen(false);
        else onClose();
        return;
      }

      if ((e.key === "t" || e.key === "T") && availability.both && !showKirafesDynamic) {
        e.preventDefault();
        setCompareMode(false);
        setVariant((prev) => (prev === "trained" ? "untrained" : "trained"));
        setTrainingFlash((n) => n + 1);
        return;
      }

      if ((e.key === "c" || e.key === "C") && availability.both && !showKirafesDynamic && !fullscreen) {
        e.preventDefault();
        setCompareMode((v) => !v);
        return;
      }

      if ((e.key === "z" || e.key === "Z") && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setFullscreen((v) => !v);
        return;
      }

      if (!canNavigate || !onSelectItem) return;

      if (e.key === "ArrowLeft" && navIndex > 0) {
        e.preventDefault();
        onSelectItem(items[navIndex - 1]);
        return;
      }

      if (e.key === "ArrowRight" && navIndex < items.length - 1) {
        e.preventDefault();
        onSelectItem(items[navIndex + 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canRender, fullscreen, onClose, canNavigate, navIndex, items, onSelectItem, availability.both, showKirafesDynamic]);

  // Allow opening from costume gallery even when image paths are missing but Live2D exists.
  if (!item || !canRender) return null;

  const showToggle = availability.both;
  const cardName = getCardName(item.card, locale);

  return (
    <>
      <AnimatePresence>
        {item && !fullscreen && (
          <motion.div
            key="card-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="card-detail-backdrop"
            onClick={onClose}
          >
            {canNavigate ? (
              <>
                <CardDetailNavButton direction="prev" disabled={!canGoPrev} onClick={goPrev} label={t("card.prevCard")} />
                <CardDetailNavButton direction="next" disabled={!canGoNext} onClick={goNext} label={t("card.nextCard")} />
              </>
            ) : null}
            <CardPaletteBackground gradient={palette.gradient} className="card-palette-bg--modal" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={cardName}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={cn("card-detail-panel-wrap", "card-detail-panel")}
              style={{ "--card-accent": accentColor } as CSSProperties}
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="card-detail-close" onClick={onClose} aria-label={t("common.close")}>
                <svg viewBox="0 0 20 20" className="card-detail-close__icon" fill="none" aria-hidden>
                  <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </button>

              <div className="card-detail-header">
                <CardFavoriteButton
                  displayKey={activeKey}
                  card={item.card}
                  variant={variant}
                  className="card-detail-favorite"
                />
                {canNavigate ? (
                  <p className="card-detail-nav-position">
                    {t("card.navPosition")
                      .replace("{current}", String(navIndex + 1))
                      .replace("{total}", String(items.length))}
                  </p>
                ) : null}
              </div>

              <div className="card-detail-visual-row">
                <div className="card-detail-main">
                  <div className="card-detail-image-stack">
                    {showKirafesDynamic ? (
                      <KirafesDynamicStage
                        cardSrc={activeSrc}
                        cardName={cardName}
                        videoSrc={item.card.kirafes_video}
                        bilibiliBvid={item.card.bilibili_bvid}
                      />
                    ) : compareMode && availability.both ? (
                      <div className="card-detail-compare">
                        <div className="card-detail-image-frame card-detail-image-frame--exhibit card-detail-compare__frame">
                          <div className="card-detail-compare__layer">
                            <AssetImage
                              src={getCardVariantSrc(item.card, "untrained")}
                              alt={`${cardName} (${t("card.beforeTraining")})`}
                              fill
                              variant="full"
                              progressive
                              priority
                              className="card-detail-image object-contain"
                            />
                          </div>
                          <div
                            className="card-detail-compare__layer card-detail-compare__layer--top"
                            style={{
                              clipPath: `inset(0 ${100 - comparePos}% 0 0)`,
                              WebkitClipPath: `inset(0 ${100 - comparePos}% 0 0)`,
                            }}
                          >
                            <AssetImage
                              src={getCardVariantSrc(item.card, "trained")}
                              alt={`${cardName} (${t("card.afterTraining")})`}
                              fill
                              variant="full"
                              progressive
                              priority
                              className="card-detail-image object-contain"
                            />
                          </div>
                          <span
                            className="card-detail-compare__divider"
                            style={{ left: `${comparePos}%` }}
                            aria-hidden
                          >
                            <span className="card-detail-compare__handle">★</span>
                          </span>
                          <span className="card-detail-compare__pill card-detail-compare__pill--left">
                            ✦ {t("card.afterTraining")}
                          </span>
                          <span className="card-detail-compare__pill card-detail-compare__pill--right">
                            ★ {t("card.beforeTraining")}
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={comparePos}
                            onChange={(e) => setComparePos(Number(e.target.value))}
                            className="card-detail-compare__range"
                            aria-label={locale === "en" ? "Compare before and after training" : locale === "ja" ? "特訓前後を比較" : "拖动对比特训前后"}
                          />
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="card-detail-image-btn"
                        onClick={() => setFullscreen(true)}
                        aria-label={t("card.fullscreenPreview")}
                      >
                        <div className="card-detail-image-frame card-detail-image-frame--exhibit">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={`${item.key}-${variant}`}
                              initial={{ opacity: 0, scale: 1.025 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.985 }}
                              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                              className="card-detail-image-layer"
                            >
                              <AssetImage
                                src={activeSrc}
                                alt={cardName}
                                fill
                                variant="full"
                                progressive
                                priority
                                className="card-detail-image object-contain"
                              />
                            </motion.div>
                          </AnimatePresence>
                          {trainingFlash > 0 ? (
                            <span
                              key={trainingFlash}
                              className={cn(
                                "card-training-flash",
                                variant === "trained" && "card-training-flash--awaken"
                              )}
                              aria-hidden
                            />
                          ) : null}
                          <div className="card-detail-image-glow" aria-hidden />
                        </div>
                      </button>
                    )}
                  </div>

                  <div className="card-detail-controls">
                    {isKirafes ? (
                      <div className="card-detail-toggle-wrap card-detail-toggle-wrap--below">
                        <div className="card-detail-toggle" role="tablist" aria-label={t("card.kirafesPreviewMode")}>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={kirafesMode === "static" ? "true" : "false"}
                            className={cn(
                              "card-detail-toggle-btn",
                              kirafesMode === "static" && "card-detail-toggle-btn--active"
                            )}
                            onClick={() => setKirafesMode("static")}
                          >
                            {t("card.staticArt")}
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={kirafesMode === "dynamic" ? "true" : "false"}
                            className={cn(
                              "card-detail-toggle-btn",
                              kirafesMode === "dynamic" && "card-detail-toggle-btn--active"
                            )}
                            onClick={() => setKirafesMode("dynamic")}
                          >
                            {t("card.dynamicArt")}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {showToggle ? (
                      <div className="card-detail-toggle-wrap card-detail-toggle-wrap--below">
                        <div className="card-detail-variant-pair" role="tablist" aria-label={t("card.viewMode")}>
                          {(
                            [
                              ["untrained", availability.untrained, t("card.beforeTraining")],
                              ["trained", availability.trained, t("card.afterTraining")],
                            ] as const
                          ).map(([mode, enabled, label]) => {
                            const src = getCardVariantSrc(item.card, mode);
                            return (
                              <button
                                key={mode}
                                type="button"
                                role="tab"
                                aria-selected={variant === mode ? "true" : "false"}
                                disabled={!enabled || !src}
                                className={cn(
                                  "card-detail-variant-btn",
                                  mode === "trained" && "card-detail-variant-btn--trained",
                                  variant === mode && "card-detail-variant-btn--active"
                                )}
                                onClick={() => {
                                  setCompareMode(false);
                                  if (effectiveVariant !== mode) {
                                    setVariant(mode);
                                    setTrainingFlash((n) => n + 1);
                                  }
                                }}
                              >
                                {src ? (
                                  <span className="card-detail-variant-btn__thumb">
                                    <AssetImage
                                      src={src}
                                      alt=""
                                      variant="thumb"
                                      className="card-detail-variant-btn__img"
                                    />
                                  </span>
                                ) : null}
                                <span className="card-detail-variant-btn__label">
                                  <span
                                    className={cn(
                                      "card-detail-variant-btn__star",
                                      mode === "trained"
                                        ? "card-detail-variant-btn__star--rainbow"
                                        : "card-detail-variant-btn__star--gold"
                                    )}
                                    aria-hidden
                                  >
                                    {mode === "trained" ? "✦" : "★"}
                                  </span>
                                  {label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}

                    <CardDetailExhibitStrip card={item.card} />

                    <div className="card-detail-action-row">
                      <CardCollectionButtons cardId={item.card.id} mode="labeled" />
                      {availability.both && !showKirafesDynamic ? (
                        <button
                          type="button"
                          className={cn(
                            "card-detail-fullscreen-btn card-detail-compare-btn",
                            compareMode && "is-active"
                          )}
                          onClick={() => setCompareMode((v) => !v)}
                        >
                          <svg viewBox="0 0 18 18" className="card-detail-btn-icon" fill="none" aria-hidden>
                            <path
                              d="M9 2.5v13M5.5 6 2.5 9l3 3M12.5 6l3 3-3 3"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>
                            {compareMode
                              ? locale === "en"
                                ? "Exit Compare"
                                : locale === "ja"
                                  ? "比較を終了"
                                  : "退出对比"
                              : locale === "en"
                                ? "Split Compare"
                                : locale === "ja"
                                  ? "特訓前後比較"
                                  : "特训分屏对比"}
                          </span>
                        </button>
                      ) : null}

                      <button type="button" className="card-detail-fullscreen-btn" onClick={() => setFullscreen(true)}>
                        <svg viewBox="0 0 18 18" className="card-detail-btn-icon" fill="none" aria-hidden>
                          <path
                            d="M3 6.5V3h3.5M15 6.5V3h-3.5M3 11.5V15h3.5M15 11.5V15h-3.5"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>{t("card.fullscreenPreview")}</span>
                      </button>

                      {activeSrc ? (
                        <a
                          href={assetUrl(activeSrc)}
                          download={`${item.card.id}_${variant}.png`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="card-detail-fullscreen-btn card-detail-download-btn"
                        >
                          <svg viewBox="0 0 18 18" className="card-detail-btn-icon" fill="none" aria-hidden>
                            <path
                              d="M9 3v8.5M5.75 8.5 9 11.75 12.25 8.5M3.5 14.5h11"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <span>{locale === "en" ? "Download HD" : locale === "ja" ? "高画質保存" : "下载原图"}</span>
                        </a>
                      ) : null}
                    </div>

                    <div className="card-detail-shortcuts" aria-hidden>
                      {canNavigate ? (
                        <span className="card-detail-shortcut">
                          <kbd>←</kbd>
                          <kbd>→</kbd>
                          <span>{locale === "ja" ? "切替" : locale === "en" ? "Prev/Next" : "切卡"}</span>
                        </span>
                      ) : null}
                      {availability.both && !showKirafesDynamic ? (
                        <>
                          <span className="card-detail-shortcut">
                            <kbd>T</kbd>
                            <span>{locale === "ja" ? "特訓切替" : locale === "en" ? "Training" : "特训切换"}</span>
                          </span>
                          <span className="card-detail-shortcut">
                            <kbd>C</kbd>
                            <span>{locale === "ja" ? "比較" : locale === "en" ? "Compare" : "分屏对比"}</span>
                          </span>
                        </>
                      ) : null}
                      <span className="card-detail-shortcut">
                        <kbd>Z</kbd>
                        <span>{locale === "ja" ? "全画面" : locale === "en" ? "Zoom" : "全屏"}</span>
                      </span>
                      <span className="card-detail-shortcut">
                        <kbd>Esc</kbd>
                        <span>{locale === "ja" ? "閉じる" : locale === "en" ? "Close" : "关闭"}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {characterId > 0 ? (
                  <CardLive2DViewer
                    characterId={characterId}
                    live2dAssetBundleName={item.card.live2d_asset_bundle_name}
                    sdResourceName={item.card.sd_resource_name}
                    characterName={cardName}
                    className="card-detail-sidebar"
                  />
                ) : null}
              </div>

              {item.card.bestdori_card_id ? (
                <div className="px-4 pb-4">
                  <StoryReaderPanel mode="card" cardId={item.card.bestdori_card_id} compact />
                </div>
              ) : null}

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {item && fullscreen && (
          <motion.div
            key="card-detail-fullscreen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="card-detail-fullscreen"
            onClick={() => setFullscreen(false)}
          >
            {canNavigate ? (
              <>
                <CardDetailNavButton direction="prev" disabled={!canGoPrev} onClick={goPrev} label={t("card.prevCard")} />
                <CardDetailNavButton direction="next" disabled={!canGoNext} onClick={goNext} label={t("card.nextCard")} />
              </>
            ) : null}
            <CardPaletteBackground gradient={palette.gradient} className="card-palette-bg--fullscreen" />
            <button
              type="button"
              className="card-detail-fullscreen-close"
              onClick={() => setFullscreen(false)}
              aria-label={t("common.close")}
            >
              <svg viewBox="0 0 20 20" className="card-detail-close__icon" fill="none" aria-hidden>
                <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              </svg>
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="card-detail-fullscreen-inner"
              onClick={(e) => e.stopPropagation()}
            >
              {showKirafesDynamic ? (
                <div className="card-detail-fullscreen-dynamic">
                  <KirafesDynamicStage
                    cardSrc={activeSrc}
                    cardName={cardName}
                    videoSrc={item.card.kirafes_video}
                    bilibiliBvid={item.card.bilibili_bvid}
                  />
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${item.key}-${variant}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.38 }}
                    className="card-detail-fullscreen-image-wrap"
                    onClick={() => setFullscreen(false)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- 4K upscaled or lossless full-resolution preview */}
                    <img
                      src={activeFullscreen4K?.url ?? activeFullUrl}
                      alt={cardName}
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      className="card-detail-fullscreen-image"
                    />
                  </motion.div>
                </AnimatePresence>
              )}
              <p className="card-detail-fullscreen-caption">
                {!showKirafesDynamic ? (
                  <span className="card-detail-fullscreen-quality">
                    {activeFullscreen4K
                      ? `4K UHD · ${activeFullscreen4K.width}×${activeFullscreen4K.height}`
                      : "HD · 4K…"}
                  </span>
                ) : null}
                {isKirafes && showKirafesDynamic
                  ? t("card.dynamicArt")
                  : effectiveVariant === "trained"
                    ? t("card.afterTraining")
                    : t("card.beforeTraining")}{" "}
                · {cardName}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
