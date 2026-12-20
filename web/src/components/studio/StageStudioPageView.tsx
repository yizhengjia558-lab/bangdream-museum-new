"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { useLocale } from "@/components/i18n/LocaleProvider";
import {
  getCardTrimAssetPath,
  getCardTrimDirectUrl,
  getCharacterSdCandidates,
} from "@/lib/bestdori-assets";
import { isLive2DProxyAvailable } from "@/lib/live2d-proxy";
import { fetchCardsCatalog, getCharacterSummaries } from "@/lib/data";
import type { CardData } from "@/lib/data-types";
import { getBandName, getCardName, getCharacterName } from "@/lib/i18n/display";
import { extractStageChibiPose } from "@/lib/sd-sheet";
import { BAND_THEMES, getBandByFolder } from "@/lib/themes";
import { assetUrl, cn } from "@/lib/utils";

const Live2DViewer = dynamic(
  () => import("@/components/live2d/Live2DViewer").then((m) => m.Live2DViewer),
  { ssr: false }
);

type StageBgId = "circle" | "starry" | "sunset" | "sakura" | "gothic";
type SlotDisplayMode = "chibi" | "live2d" | "hidden";

interface StudioSlot {
  characterId: number;
  cardId: string | null;
  mode: SlotDisplayMode;
  x: number; // percentage 8..92
  y: number; // bottom offset percentage 0..45
  scale: number; // 0.6..1.5
  flip: boolean;
  z: number; // 1..5
}

const STAGE_BGS: Array<{ id: StageBgId; label: string; src: string }> = [
  { id: "circle", label: "CiRCLE 协力舞台", src: "/images/stages/circle-live.jpg" },
  { id: "starry", label: "星空音乐节", src: "/images/stages/starry-fes.svg" },
  { id: "sunset", label: "夕阳天台", src: "/images/stages/sunset-rooftop.jpg" },
  { id: "sakura", label: "樱花礼堂", src: "/images/stages/sakura-hall.jpg" },
  { id: "gothic", label: "哥特霓虹", src: "/images/stages/gothic-neon.svg" },
];

function loadStageImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const FORMATION_PRESETS: Record<
  "line" | "vshape" | "depth",
  Array<{ x: number; y: number; scale: number; z: number }>
> = {
  line: [
    { x: 14, y: 6, scale: 1, z: 2 },
    { x: 32, y: 6, scale: 1, z: 3 },
    { x: 50, y: 6, scale: 1.08, z: 5 },
    { x: 68, y: 6, scale: 1, z: 3 },
    { x: 86, y: 6, scale: 1, z: 2 },
  ],
  vshape: [
    { x: 13, y: 14, scale: 0.92, z: 1 },
    { x: 31, y: 9, scale: 0.98, z: 3 },
    { x: 50, y: 4, scale: 1.12, z: 5 },
    { x: 69, y: 9, scale: 0.98, z: 3 },
    { x: 87, y: 14, scale: 0.92, z: 1 },
  ],
  depth: [
    { x: 18, y: 16, scale: 0.88, z: 1 },
    { x: 36, y: 5, scale: 1.04, z: 4 },
    { x: 52, y: 8, scale: 1.1, z: 5 },
    { x: 68, y: 5, scale: 1.02, z: 4 },
    { x: 84, y: 16, scale: 0.88, z: 1 },
  ],
};

const chibiPoseCache = new Map<string, string>();

function StudioChibiFigure({
  characterId,
  sdResourceName,
  alt,
}: {
  characterId: number;
  sdResourceName?: string | null;
  alt: string;
}) {
  const candidates = useMemo(
    () => getCharacterSdCandidates(characterId, sdResourceName),
    [characterId, sdResourceName]
  );
  const cacheKey = `${characterId}:${sdResourceName ?? ""}`;
  const [poseUrl, setPoseUrl] = useState<string | null>(
    () => chibiPoseCache.get(cacheKey) ?? null
  );

  useEffect(() => {
    const cached = chibiPoseCache.get(cacheKey);
    if (cached) {
      const raf = window.requestAnimationFrame(() => setPoseUrl(cached));
      return () => window.cancelAnimationFrame(raf);
    }

    let cancelled = false;
    (async () => {
      for (const src of candidates) {
        try {
          const extracted = await extractStageChibiPose(src);
          if (cancelled) return;
          if (extracted?.dataUrl) {
            chibiPoseCache.set(cacheKey, extracted.dataUrl);
            setPoseUrl(extracted.dataUrl);
            return;
          }
        } catch {
          /* try next candidate */
        }
      }
      if (!cancelled) setPoseUrl(null);
    })();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, candidates]);

  if (!poseUrl) {
    return <span className="gbp-form-stage__empty" aria-hidden>★</span>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={poseUrl}
      alt={alt}
      className="gbp-form-stage__chibi-img studio-chibi-img"
      draggable={false}
    />
  );
}

const DEFAULT_SLOTS: StudioSlot[] = [
  { characterId: 2, cardId: null, mode: "chibi", x: 14, y: 6, scale: 1, flip: false, z: 2 },
  { characterId: 3, cardId: null, mode: "chibi", x: 32, y: 6, scale: 1, flip: false, z: 3 },
  { characterId: 1, cardId: null, mode: "chibi", x: 50, y: 6, scale: 1, flip: false, z: 5 },
  { characterId: 4, cardId: null, mode: "chibi", x: 68, y: 6, scale: 1, flip: false, z: 3 },
  { characterId: 5, cardId: null, mode: "chibi", x: 86, y: 6, scale: 1, flip: false, z: 2 },
];

function StudioLive2DFigure({
  bundle,
  sdResourceName,
  characterId,
  alt,
}: {
  bundle: string;
  sdResourceName?: string | null;
  characterId: number;
  alt: string;
}) {
  const [live2dFailed, setLive2dFailed] = useState(() => !isLive2DProxyAvailable());
  const [fallbackIdx, setFallbackIdx] = useState(0);

  const trimCandidates = useMemo(() => {
    const sd = sdResourceName || `sd${String(characterId).padStart(3, "0")}001`;
    const urls: string[] = [];
    for (const variant of ["after_training", "normal"] as const) {
      const rel = getCardTrimAssetPath(sd, variant, "jp");
      urls.push(`https://images.weserv.nl/?url=${encodeURIComponent(`bestdori.com/assets/${rel}`)}&n=-1`);
      urls.push(getCardTrimDirectUrl(sd, variant, "jp"));
    }
    return [...new Set(urls)];
  }, [sdResourceName, characterId]);

  if (live2dFailed) {
    const src = trimCandidates[fallbackIdx];
    if (src) {
      return (
        <div className="studio-live2d-box flex items-end justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            crossOrigin="anonymous"
            className="studio-live2d-fallback-img h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
            draggable={false}
            onError={() => setFallbackIdx((i) => i + 1)}
          />
        </div>
      );
    }
    return (
      <div className="studio-live2d-box flex items-end justify-center">
        <StudioChibiFigure characterId={characterId} sdResourceName={sdResourceName} alt={alt} />
      </div>
    );
  }

  return (
    <div className="studio-live2d-box">
      <Live2DViewer
        key={bundle}
        assetBundleName={bundle}
        className="studio-live2d-viewer"
        motionProfile="idle"
        onError={() => setLive2dFailed(true)}
      />
    </div>
  );
}

export function StageStudioPageView() {
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [slots, setSlots] = useState<StudioSlot[]>(DEFAULT_SLOTS);
  const [activeSlot, setActiveSlot] = useState<number>(2);
  const [stageBg, setStageBg] = useState<StageBgId>("circle");
  const [showPedestals, setShowPedestals] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState("");

  const allMembers = useMemo(() => getCharacterSummaries(), []);
  const memberById = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m])),
    [allMembers]
  );

  useEffect(() => {
    let cancelled = false;
    fetchCardsCatalog()
      .then((cards) => {
        if (!cancelled) setCatalog(cards);
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cardsByChar = useMemo(() => {
    const map = new Map<number, CardData[]>();
    if (!catalog) return map;
    for (const c of catalog) {
      if (!c.character_id) continue;
      if (!c.live2d_asset_bundle_name && !c.sd_resource_name) continue;
      const list = map.get(c.character_id) ?? [];
      list.push(c);
      map.set(c.character_id, list);
    }
    return map;
  }, [catalog]);

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2600);
  };

  const resolveSlotCard = (slot: StudioSlot): CardData | null => {
    const list = cardsByChar.get(slot.characterId) ?? [];
    if (slot.cardId) {
      const exact = list.find((c) => c.id === slot.cardId);
      if (exact) return exact;
    }
    return list.find((c) => c.live2d_asset_bundle_name && c.sd_resource_name) ?? list[0] ?? null;
  };

  const resolveLive2DBundle = (slot: StudioSlot, card: CardData | null): string | null => {
    if (card?.live2d_asset_bundle_name) return card.live2d_asset_bundle_name;
    const list = cardsByChar.get(slot.characterId) ?? [];
    return list.find((c) => c.live2d_asset_bundle_name)?.live2d_asset_bundle_name ?? null;
  };

  const updateSlot = (index: number, patch: Partial<StudioSlot>) => {
    setSlots((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const setAllModes = (mode: "chibi" | "live2d") => {
    setSlots((prev) => prev.map((s) => (s.mode === "hidden" ? s : { ...s, mode })));
    flashToast(mode === "live2d" ? "已将舞台 5 人全部切换为 Live2D" : "已将舞台 5 人全部切换为编成同款 Q 版小人");
  };

  const applyPreset = (presetKey: keyof typeof FORMATION_PRESETS) => {
    const preset = FORMATION_PRESETS[presetKey];
    setSlots((prev) =>
      prev.map((s, idx) => ({
        ...s,
        ...preset[idx],
      }))
    );
  };

  const loadBandLineup = (bandFolder: string) => {
    const members = allMembers.filter((m) => m.band_folder === bandFolder).slice(0, 5);
    if (!members.length) return;
    // Vocalist / member 0 in center slot 2
    const ordered = [members[1], members[2], members[0], members[3], members[4]];
    setSlots((prev) =>
      prev.map((s, idx) => ({
        ...s,
        characterId: ordered[idx]?.id ?? s.characterId,
        cardId: null,
        mode: s.mode === "hidden" ? "chibi" : s.mode,
      }))
    );
    const band = getBandByFolder(bandFolder);
    flashToast(`已切换为 ${band ? getBandName(band, locale) : bandFolder} 全员阵容`);
  };

  const importMainFormation = () => {
    try {
      const raw = localStorage.getItem("bd-formations-v1");
      if (!raw || !catalog) {
        flashToast("暂未找到主编成存档，请先在「编成」页配置队伍");
        return;
      }
      const parsed = JSON.parse(raw) as {
        mainDeck?: number;
        decks?: Array<{ cardIds?: Array<string | null> }>;
      };
      const deck = parsed.decks?.[parsed.mainDeck ?? 0] ?? parsed.decks?.[0];
      if (!deck?.cardIds?.some(Boolean)) {
        flashToast("主编成暂无成员");
        return;
      }
      const byId = new Map(catalog.map((c) => [c.id, c]));
      setSlots((prev) =>
        prev.map((s, idx) => {
          const cid = deck.cardIds?.[idx];
          const card = cid ? byId.get(cid) : null;
          if (!card?.character_id) return s;
          return {
            ...s,
            characterId: card.character_id,
            cardId: card.id,
            mode: s.mode === "hidden" ? "chibi" : s.mode,
          };
        })
      );
      flashToast("已同步你的主编成 5 人及对应服装！");
    } catch {
      flashToast("同步主编成失败");
    }
  };

  const exportSnapshot = async () => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    setExporting(true);
    try {
      const rect = stageEl.getBoundingClientRect();
      const W = 1600;
      const H = Math.max(820, Math.round((rect.height / Math.max(rect.width, 1)) * W));
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No 2D context");

      // Paint selected illustrated 16:9 stage background (cover-fit)
      const bgInfo = STAGE_BGS.find((b) => b.id === stageBg) ?? STAGE_BGS[0];
      const bgImg = await loadStageImage(assetUrl(bgInfo.src));
      if (bgImg && bgImg.naturalWidth > 0) {
        const scale = Math.max(W / bgImg.naturalWidth, H / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * scale;
        const dh = bgImg.naturalHeight * scale;
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "#1c1330");
        g.addColorStop(1, "#2a1b42");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      const scaleX = W / Math.max(rect.width, 1);
      const scaleY = H / Math.max(rect.height, 1);

      const orderedActors = [...stageEl.querySelectorAll<HTMLElement>("[data-studio-actor]")].sort(
        (a, b) => Number(a.dataset.studioZ || 1) - Number(b.dataset.studioZ || 1)
      );

      for (const actor of orderedActors) {
        const flipped = actor.dataset.studioFlip === "1";
        const visual =
          actor.querySelector<HTMLCanvasElement>("canvas") ??
          actor.querySelector<HTMLImageElement>("img.studio-live2d-fallback-img") ??
          actor.querySelector<HTMLImageElement>("img.studio-chibi-img");
        if (!visual) continue;
        const vRect = visual.getBoundingClientRect();
        if (vRect.width <= 0 || vRect.height <= 0) continue;

        const dx = (vRect.left - rect.left) * scaleX;
        const dy = (vRect.top - rect.top) * scaleY;
        const dw = vRect.width * scaleX;
        const dh = vRect.height * scaleY;

        ctx.save();
        if (flipped) {
          ctx.translate(dx + dw / 2, dy + dh / 2);
          ctx.scale(-1, 1);
          ctx.drawImage(visual, -dw / 2, -dh / 2, dw, dh);
        } else {
          ctx.drawImage(visual, dx, dy, dw, dh);
        }
        ctx.restore();
      }

      const a = document.createElement("a");
      a.download = `bangdream-stage-studio-${stageBg}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      flashToast("5人高清舞台合影 PNG 已保存！");
    } catch {
      flashToast("合影导出失败，请等待 Live2D / Q版加载完成后重试");
    } finally {
      setExporting(false);
    }
  };

  const currentSlot = slots[activeSlot] ?? slots[0];
  const currentCharCards = useMemo(
    () => cardsByChar.get(currentSlot.characterId) ?? [],
    [cardsByChar, currentSlot.characterId]
  );

  return (
    <div className="museum-page studio-page">
      <BandBackButton color="#ff5a7a" fallbackHref="/" />

      <section className="page-section relative pt-24 pb-16 sm:pt-28">
        <div className="page-container">
          <div className="studio-header">
            <div>
              <h1 className="studio-title">5人自由舞台合影工坊</h1>
              <p className="studio-sub">
                5 位角色同台亮相 · 每位角色支持独立切换「Live2D」与「编成同款 Q 版小人」，自由换装、调位并一键合影导出。
              </p>
            </div>
            <div className="studio-header__quick">
              <button type="button" className="studio-pill-btn" onClick={importMainFormation}>
                同步主编成 5 人
              </button>
              <button type="button" className="studio-pill-btn" onClick={() => setAllModes("chibi")}>
                全员 Q 版
              </button>
              <button type="button" className="studio-pill-btn" onClick={() => setAllModes("live2d")}>
                全员 Live2D
              </button>
              <button
                type="button"
                className="studio-primary-btn"
                disabled={exporting}
                onClick={exportSnapshot}
              >
                {exporting ? "合成中…" : "一键导出合影 PNG"}
              </button>
            </div>
          </div>

          {toast ? (
            <div className="profile-toast" role="status">
              {toast}
            </div>
          ) : null}

          {/* Toolbar: Stage BG + Presets + Quick Band Switch */}
          <div className="studio-toolbar">
            <div className="studio-toolbar__group">
              <span className="studio-toolbar__label">舞台背景</span>
              <div className="studio-chip-row">
                {STAGE_BGS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    className={cn("studio-chip", stageBg === bg.id && "is-active")}
                    onClick={() => setStageBg(bg.id)}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="studio-toolbar__group">
              <span className="studio-toolbar__label">一键队形</span>
              <div className="studio-chip-row">
                <button type="button" className="studio-chip" onClick={() => applyPreset("line")}>
                  经典一字
                </button>
                <button type="button" className="studio-chip" onClick={() => applyPreset("vshape")}>
                  V 字 C 位
                </button>
                <button type="button" className="studio-chip" onClick={() => applyPreset("depth")}>
                  前后错落
                </button>
                <label className="studio-check">
                  <input
                    type="checkbox"
                    checked={showPedestals}
                    onChange={(e) => setShowPedestals(e.target.checked)}
                  />
                  <span>Q版底座</span>
                </label>
              </div>
            </div>

            <div className="studio-toolbar__group">
              <span className="studio-toolbar__label">整团出场</span>
              <select
                className="studio-select"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) loadBandLineup(e.target.value);
                  e.target.value = "";
                }}
              >
                <option value="" disabled>
                  选择乐队全员上台…
                </option>
                {BAND_THEMES.map((b) => (
                  <option key={b.slug} value={b.folder}>
                    {getBandName(b, locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Shared 5-Character Interactive Stage */}
          {(() => {
            const activeBg = STAGE_BGS.find((b) => b.id === stageBg) ?? STAGE_BGS[0];
            const centerMember = memberById.get(slots[2]?.characterId ?? 1);
            const centerBand = centerMember ? getBandByFolder(centerMember.band_folder) : undefined;
            return (
          <div ref={stageRef} className={cn("studio-stage", `studio-stage--${stageBg}`)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(activeBg.src)}
              alt=""
              className="studio-stage__bg-img"
              draggable={false}
            />
            <div className="studio-stage__lights" aria-hidden />
            {centerBand ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={assetUrl(`/icons/bands/${centerBand.slug}.svg`)}
                alt=""
                className="studio-stage__floor-emblem"
                draggable={false}
              />
            ) : null}
            <div className="studio-stage__floor" aria-hidden />

            {slots.map((slot, idx) => {
              if (slot.mode === "hidden") return null;
              const member = memberById.get(slot.characterId);
              const card = resolveSlotCard(slot);
              const live2dBundle = resolveLive2DBundle(slot, card);
              const bandTheme = member ? getBandByFolder(member.band_folder) : undefined;
              const isLeader = idx === 2;
              const isSelected = activeSlot === idx;
              const actorStyle = {
                left: `${slot.x}%`,
                bottom: `${slot.y}%`,
                zIndex: slot.z + 2,
                transform: `translateX(-50%) scale(${slot.scale})`,
                ["--pedestal-primary" as string]: bandTheme?.colors.primary ?? "var(--brand-pink)",
                ["--pedestal-secondary" as string]: bandTheme?.colors.secondary ?? "var(--brand-pink-light)",
                ["--pedestal-accent" as string]: bandTheme?.colors.accent ?? "var(--brand-peach)",
              } as CSSProperties;

              return (
                <div
                  key={idx}
                  data-studio-actor={idx}
                  data-studio-z={slot.z}
                  data-studio-flip={slot.flip ? "1" : "0"}
                  className={cn(
                    "studio-actor",
                    `studio-actor--${slot.mode}`,
                    isSelected && "is-selected"
                  )}
                  style={actorStyle}
                  onClick={() => setActiveSlot(idx)}
                >
                  <div className={cn("studio-actor__inner", slot.flip && "is-flipped")}>
                    {slot.mode === "live2d" && live2dBundle ? (
                      <StudioLive2DFigure
                        key={`${idx}-${live2dBundle}`}
                        bundle={live2dBundle}
                        sdResourceName={card?.sd_resource_name}
                        characterId={slot.characterId}
                        alt={member ? getCharacterName(member, locale) : ""}
                      />
                    ) : (
                      <div
                        className={cn(
                          "gbp-form-stage__spot studio-chibi-spot",
                          isLeader && "gbp-form-stage__spot--leader"
                        )}
                        data-band={bandTheme?.slug}
                      >
                        {showPedestals ? <span className="gbp-form-stage__beam" aria-hidden /> : null}
                        <div className="gbp-form-stage__chibi studio-chibi-wrap">
                          <StudioChibiFigure
                            characterId={slot.characterId}
                            sdResourceName={card?.sd_resource_name}
                            alt={member ? getCharacterName(member, locale) : ""}
                          />
                        </div>
                        {showPedestals ? (
                          <div
                            className={cn(
                              "gbp-form-stage__pedestal",
                              isLeader && "gbp-form-stage__pedestal--leader"
                            )}
                            data-band={bandTheme?.slug}
                            aria-hidden
                          >
                            <span className="gbp-form-stage__pedestal-surface">
                              <span className="gbp-form-stage__pedestal-pattern" />
                              {bandTheme ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={assetUrl(`/icons/bands/${bandTheme.slug}.svg`)}
                                  alt=""
                                  className="gbp-form-stage__pedestal-watermark"
                                  draggable={false}
                                />
                              ) : null}
                              <span className="gbp-form-stage__pedestal-sheen" />
                            </span>
                            <span className="gbp-form-stage__pedestal-ring" />
                            {isLeader ? <span className="gbp-form-stage__pedestal-crown-ring" /> : null}
                            {bandTheme ? (
                              <span className="gbp-form-stage__pedestal-badge">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={assetUrl(`/icons/bands/${bandTheme.slug}.svg`)}
                                  alt=""
                                  className="gbp-form-stage__pedestal-badge-img"
                                  draggable={false}
                                />
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
            );
          })()}

          {/* 5 Slot Selector Tabs */}
          <div className="studio-slot-tabs" role="tablist" aria-label="舞台 5 个角色槽位">
            {slots.map((slot, idx) => {
              const member = memberById.get(slot.characterId);
              const active = activeSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cn("studio-slot-tab", active && "is-active")}
                  onClick={() => setActiveSlot(idx)}
                >
                  <span className="studio-slot-tab__pos">
                    {idx === 2 ? "C位 · 3号" : `${idx + 1}号位`}
                  </span>
                  <strong className="studio-slot-tab__name">
                    {member ? getCharacterName(member, locale) : "未选择"}
                  </strong>
                  <span className="studio-slot-tab__mode">
                    {slot.mode === "live2d" ? "Live2D" : slot.mode === "chibi" ? "Q版小人" : "已隐藏"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Slot Detailed Controls */}
          <div className="studio-inspector">
            <div className="studio-inspector__row">
              <div className="studio-field">
                <label>呈现方式（每个角色独立切换）</label>
                <div className="studio-mode-seg">
                  <button
                    type="button"
                    className={cn("studio-chip", currentSlot.mode === "live2d" && "is-active")}
                    onClick={() => updateSlot(activeSlot, { mode: "live2d" })}
                  >
                    Live2D 动态立绘
                  </button>
                  <button
                    type="button"
                    className={cn("studio-chip", currentSlot.mode === "chibi" && "is-active")}
                    onClick={() => updateSlot(activeSlot, { mode: "chibi" })}
                  >
                    编成同款 Q 版小人
                  </button>
                  <button
                    type="button"
                    className={cn("studio-chip", currentSlot.mode === "hidden" && "is-active")}
                    onClick={() => updateSlot(activeSlot, { mode: "hidden" })}
                  >
                    隐藏此位
                  </button>
                </div>
              </div>

              <div className="studio-field">
                <label>角色选择</label>
                <select
                  className="studio-select"
                  value={currentSlot.characterId}
                  onChange={(e) =>
                    updateSlot(activeSlot, {
                      characterId: Number(e.target.value),
                      cardId: null,
                    })
                  }
                >
                  {BAND_THEMES.map((b) => (
                    <optgroup key={b.slug} label={getBandName(b, locale)}>
                      {allMembers
                        .filter((m) => m.band_folder === b.folder)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {getCharacterName(m, locale)}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="studio-field">
                <label>服装 / 卡面造型（共 {currentCharCards.length} 套）</label>
                <select
                  className="studio-select"
                  value={currentSlot.cardId ?? ""}
                  onChange={(e) => updateSlot(activeSlot, { cardId: e.target.value || null })}
                >
                  <option value="">默认推荐服装</option>
                  {currentCharCards.slice(0, 80).map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCardName(c, locale)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="studio-inspector__sliders">
              <label className="studio-slider">
                <span>水平位置 X: {currentSlot.x}%</span>
                <input
                  type="range"
                  min={8}
                  max={92}
                  value={currentSlot.x}
                  onChange={(e) => updateSlot(activeSlot, { x: Number(e.target.value) })}
                />
              </label>

              <label className="studio-slider">
                <span>垂直高度 Y: {currentSlot.y}%</span>
                <input
                  type="range"
                  min={0}
                  max={42}
                  value={currentSlot.y}
                  onChange={(e) => updateSlot(activeSlot, { y: Number(e.target.value) })}
                />
              </label>

              <label className="studio-slider">
                <span>大小缩放: {Math.round(currentSlot.scale * 100)}%</span>
                <input
                  type="range"
                  min={60}
                  max={145}
                  value={Math.round(currentSlot.scale * 100)}
                  onChange={(e) => updateSlot(activeSlot, { scale: Number(e.target.value) / 100 })}
                />
              </label>

              <label className="studio-slider">
                <span>前后层级: {currentSlot.z}</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={currentSlot.z}
                  onChange={(e) => updateSlot(activeSlot, { z: Number(e.target.value) })}
                />
              </label>

              <label className="studio-check studio-check--flip">
                <input
                  type="checkbox"
                  checked={currentSlot.flip}
                  onChange={(e) => updateSlot(activeSlot, { flip: e.target.checked })}
                />
                <span>左右镜像翻转</span>
              </label>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
