"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AssetImage } from "@/components/ui/AssetImage";
import { CardLive2DViewer } from "@/components/cards/CardLive2DViewer";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getCardName, getCardRarityLabel } from "@/lib/i18n/display";
import { costumePreviewSrc } from "@/lib/recent-cards";
import type { CardData } from "@/lib/data-types";
import { cn } from "@/lib/utils";

const STAGE_BGS = [
  { id: "default", labelZh: "默认", labelEn: "Default", labelJa: "標準" },
  { id: "circle", labelZh: "CiRCLE 舞台", labelEn: "CiRCLE", labelJa: "CiRCLE" },
  { id: "starry", labelZh: "星空夜景", labelEn: "Starry", labelJa: "星空" },
  { id: "sakura", labelZh: "樱花粉", labelEn: "Sakura", labelJa: "桜" },
  { id: "transparent", labelZh: "透明底", labelEn: "Clear", labelJa: "透過" },
] as const;

type StageBgId = (typeof STAGE_BGS)[number]["id"];

export function CostumeDetailModal({
  card,
  onClose,
  themeColor = "#e9435e",
}: {
  card: CardData | null;
  onClose: () => void;
  themeColor?: string;
}) {
  const { t, locale } = useLocale();
  const [stageBg, setStageBg] = useState<StageBgId>("default");
  const [snapMsg, setSnapMsg] = useState("");
  const live2dHostRef = useRef<HTMLDivElement>(null);
  const snapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current != null) window.clearTimeout(snapTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!card) return;
    document.body.classList.add("card-detail-open");
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.classList.remove("card-detail-open");
      document.body.style.overflow = prev;
    };
  }, [card]);

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, onClose]);

  if (!card) return null;

  const preview = costumePreviewSrc(card);
  const cardName = getCardName(card, locale);
  const characterId = card.character_id ?? 0;
  const characterName =
    locale === "ja"
      ? card.character_name_jp || card.character_name_cn || ""
      : locale === "en"
        ? card.character_name_en || card.character_name_jp || card.character_name_cn || ""
        : card.character_name_cn || card.character_name_jp || "";
  const characterHref = characterId ? `/characters/${characterId}/` : null;

  const flashSnapMsg = (msg: string) => {
    setSnapMsg(msg);
    if (snapTimerRef.current != null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => setSnapMsg(""), 2000);
  };

  const handleSnapshot = () => {
    const canvas = live2dHostRef.current?.querySelector("canvas");
    if (!canvas) {
      flashSnapMsg(locale === "en" ? "Live2D is still loading…" : locale === "ja" ? "読み込み中です…" : "Live2D 加载中，请稍候再试");
      return;
    }
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${cardName || "live2d"}-costume.png`;
      a.click();
      flashSnapMsg(locale === "en" ? "Saved PNG!" : locale === "ja" ? "PNGを保存しました" : "已保存 PNG 截图！");
    } catch {
      flashSnapMsg(locale === "en" ? "Snapshot failed" : locale === "ja" ? "保存に失敗しました" : "截图导出失败");
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        key="costume-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="card-detail-backdrop costume-detail-backdrop"
        onClick={onClose}
      >
        <motion.div
          key="costume-panel"
          role="dialog"
          aria-modal="true"
          aria-label={cardName}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.24 }}
          className="costume-detail-panel"
          style={{ ["--costume-accent" as string]: themeColor }}
          onClick={(e) => e.stopPropagation()}
        >
          <button type="button" className="costume-detail-close" onClick={onClose} aria-label={t("common.close")}>
            ×
          </button>

          <div className="costume-detail-grid">
            <div className="costume-detail-art">
              {preview ? (
                <AssetImage
                  src={preview}
                  alt={cardName}
                  fill
                  variant="full"
                  className="object-cover"
                />
              ) : null}
            </div>

            <div
              ref={live2dHostRef}
              className="costume-detail-live2d"
              data-stage-bg={stageBg}
            >
              {card.live2d_asset_bundle_name && characterId ? (
                <>
                  <CardLive2DViewer
                    characterId={characterId}
                    live2dAssetBundleName={card.live2d_asset_bundle_name}
                    sdResourceName={card.sd_resource_name}
                    characterName={characterName}
                    className="costume-detail-live2d__viewer"
                  />
                  <div className="costume-stage-toolbar">
                    <div className="costume-stage-toolbar__bgs" role="group" aria-label="Stage background">
                      {STAGE_BGS.map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          className={cn(
                            "costume-stage-bg-btn",
                            stageBg === bg.id && "is-active"
                          )}
                          onClick={() => setStageBg(bg.id)}
                        >
                          {locale === "ja" ? bg.labelJa : locale === "en" ? bg.labelEn : bg.labelZh}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="costume-stage-snap-btn"
                      onClick={handleSnapshot}
                    >
                      <svg viewBox="0 0 20 20" className="ui-inline-svg" fill="none" aria-hidden>
                        <path
                          d="M3.5 6.5h2.2l1.2-1.8h6.2l1.2 1.8h2.2a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15V8a1.5 1.5 0 0 1 1.5-1.5Z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        />
                        <circle cx="10" cy="11.2" r="2.6" stroke="currentColor" strokeWidth="1.6" />
                      </svg>
                      {locale === "en" ? "Snapshot" : locale === "ja" ? "撮影" : "拍照保存"}
                    </button>
                  </div>
                  {snapMsg ? <span className="costume-stage-toast">{snapMsg}</span> : null}
                </>
              ) : (
                <p className="costume-detail-empty">{t("costumes.noLive2d")}</p>
              )}
            </div>

            <div className="costume-detail-info">
              <p className="costume-detail-eyebrow" style={{ color: themeColor }}>
                {t("costumes.live2dBadge")}
                {card.costume_id != null ? ` · #${card.costume_id}` : ""}
              </p>
              <h3 className="costume-detail-title">{cardName}</h3>
              <p className="costume-detail-sub">
                {[characterName, card.band, getCardRarityLabel(card, locale)]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {card.event ? <p className="costume-detail-event">{card.event}</p> : null}

              <div className="costume-detail-actions">
                {characterHref ? (
                  <Link href={characterHref} className={cn("glass-button costume-detail-cta")}>
                    {t("costumes.viewCharacter")}
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
