"use client";

import { useEffect, useMemo, useState } from "react";
import { AssetImage } from "@/components/ui/AssetImage";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { CardSdFigurePreview } from "@/components/characters/CharacterChibiAvatar";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { fetchCardsCatalog, fetchSongsCatalog, getCharacterSummaries } from "@/lib/data";
import { getCardAttrColor, getCardStarCount } from "@/lib/card-attrs";
import { getBandName, getCardName, getCharacterName } from "@/lib/i18n/display";
import { cardImageUrl } from "@/lib/card-image";
import { getSongTitle } from "@/lib/songs";
import { BAND_THEMES } from "@/lib/themes";
import type { CardData, SongData } from "@/lib/data-types";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "bd-formations-v1";
const DECK_COUNT = 5;

interface BandDeck {
  name: string;
  cardIds: Array<string | null>;
  favoriteSong: string;
  tagline: string;
}

interface StoredFormations {
  mainDeck: number;
  decks: BandDeck[];
}

function makeDefaultDecks(): BandDeck[] {
  return Array.from({ length: DECK_COUNT }, (_, i) => ({
    name: `乐队 ${i + 1}`,
    cardIds: [null, null, null, null, null],
    favoriteSong: "Tokimeki Experience!",
    tagline: "キラキラドキドキ！我的专属邦邦梦幻乐队",
  }));
}

function getCardArt(card: CardData): string {
  return card.trained_file || card.trained_image || card.untrained_file || card.untrained_image || "";
}

function calcCardStats(card: CardData | null) {
  if (!card) return { perf: 0, tech: 0, vis: 0 };
  const stars = getCardStarCount(card) || 2;
  const base = stars >= 5 ? 14200 : stars === 4 ? 12400 : stars === 3 ? 9600 : 6400;
  // Deterministic slight variation per card id so each card feels distinct
  let hash = 0;
  for (let i = 0; i < card.id.length; i++) hash = (hash * 31 + card.id.charCodeAt(i)) % 997;
  const perf = base + (hash % 420);
  const tech = base + ((hash * 7) % 410);
  const vis = base + ((hash * 13) % 430);
  return { perf, tech, vis };
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function FormationPageView() {
  const { locale, t } = useLocale();
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [songs, setSongs] = useState<SongData[]>([]);
  const [activeDeckIdx, setActiveDeckIdx] = useState(0);
  const [mainDeckIdx, setMainDeckIdx] = useState(0);
  const [decks, setDecks] = useState<BandDeck[]>(makeDefaultDecks);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [filterBand, setFilterBand] = useState<string>("all");
  const [filterChar, setFilterChar] = useState<string>("all");
  const [filterAttr, setFilterAttr] = useState<string>("all");
  const [searchText, setSearchText] = useState("");
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState("");

  const allMembers = useMemo(() => getCharacterSummaries(), []);

  useEffect(() => {
    let cancelled = false;
    fetchCardsCatalog()
      .then((cards) => {
        if (!cancelled) setCatalog(cards);
      })
      .catch(() => {
        if (!cancelled) setCatalog([]);
      });
    fetchSongsCatalog()
      .then((list) => {
        if (!cancelled) setSongs(list.slice(0, 120));
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load saved decks from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredFormations>;
      if (Array.isArray(parsed.decks) && parsed.decks.length === DECK_COUNT) {
        const raf = window.requestAnimationFrame(() => {
          setDecks(parsed.decks as BandDeck[]);
          if (typeof parsed.mainDeck === "number") setMainDeckIdx(parsed.mainDeck);
        });
        return () => window.cancelAnimationFrame(raf);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persist = (nextDecks: BandDeck[], nextMain = mainDeckIdx) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ mainDeck: nextMain, decks: nextDecks } satisfies StoredFormations)
      );
    } catch {
      /* ignore */
    }
  };

  const cardById = useMemo(() => {
    const map = new Map<string, CardData>();
    if (!catalog) return map;
    for (const c of catalog) map.set(c.id, c);
    return map;
  }, [catalog]);

  // Auto-populate Deck 1 with a 5-member Poppin'Party showcase if completely empty on first load
  useEffect(() => {
    if (!catalog || !catalog.length) return;
    const isAllEmpty = decks.every((d) => d.cardIds.every((id) => !id));
    if (!isAllEmpty) return;

    const popipaMembers = allMembers.filter((m) => m.band_folder === "PoppinParty").slice(0, 5);
    const pickedIds = popipaMembers.map((m) => {
      const best = catalog
        .filter((c) => c.character_id === m.id && getCardArt(c))
        .sort((a, b) => getCardStarCount(b) - getCardStarCount(a))[0];
      return best?.id ?? null;
    });

    if (pickedIds.some(Boolean)) {
      const raf = window.requestAnimationFrame(() => {
        setDecks((prev) => {
          const next = [...prev];
          next[0] = {
            ...next[0],
            name: "Poppin'Party",
            cardIds: [
              pickedIds[1] ?? null,
              pickedIds[2] ?? null,
              pickedIds[0] ?? null,
              pickedIds[3] ?? null,
              pickedIds[4] ?? null,
            ],
          };
          return next;
        });
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [allMembers, catalog, decks]);

  const activeDeck = decks[activeDeckIdx] ?? decks[0];
  const slotCards = useMemo(
    () => activeDeck.cardIds.map((id) => (id ? cardById.get(id) ?? null : null)),
    [activeDeck.cardIds, cardById]
  );

  // Compute live GBP power & synergy bonus
  const summary = useMemo(() => {
    let perf = 0;
    let tech = 0;
    let vis = 0;
    const bandCounts = new Map<string, number>();
    const attrCounts = new Map<string, number>();

    for (const c of slotCards) {
      const st = calcCardStats(c);
      perf += st.perf;
      tech += st.tech;
      vis += st.vis;
      if (c?.band_folder) bandCounts.set(c.band_folder, (bandCounts.get(c.band_folder) ?? 0) + 1);
      if (c?.attribute) {
        const a = c.attribute.toLowerCase();
        attrCounts.set(a, (attrCounts.get(a) ?? 0) + 1);
      }
    }

    const dominantBand = [...bandCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const dominantAttr = [...attrCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    const slotBonuses = slotCards.map((c) => {
      if (!c) return 0;
      let bonus = 0;
      if (dominantBand && c.band_folder === dominantBand) bonus += 10;
      if (dominantAttr && (c.attribute || "").toLowerCase() === dominantAttr) bonus += 5;
      return bonus;
    });

    const totalBonus = slotBonuses.reduce((acc, n) => acc + n, 0);
    const mult = 1 + totalBonus / 100;
    const fPerf = Math.round(perf * mult);
    const fTech = Math.round(tech * mult);
    const fVis = Math.round(vis * mult);
    return {
      total: fPerf + fTech + fVis,
      perf: fPerf,
      tech: fTech,
      vis: fVis,
      slotBonuses,
      totalBonus,
      dominantBand,
      dominantAttr,
    };
  }, [slotCards]);

  const updateActiveDeck = (patch: Partial<BandDeck>) => {
    setDecks((prev) => {
      const next = [...prev];
      next[activeDeckIdx] = { ...next[activeDeckIdx], ...patch };
      persist(next);
      return next;
    });
  };

  const setSlotCard = (slotIdx: number, cardId: string | null) => {
    const nextIds = [...activeDeck.cardIds];
    nextIds[slotIdx] = cardId;
    updateActiveDeck({ cardIds: nextIds });
    setPickerSlot(null);
  };

  const autoRecommendBand = () => {
    if (!catalog?.length) return;
    const band = BAND_THEMES[Math.floor(Math.random() * BAND_THEMES.length)];
    const members = allMembers.filter((m) => m.band_folder === band.folder).slice(0, 5);
    const chosen = members.map((m) => {
      const pool = catalog.filter((c) => c.character_id === m.id && getCardArt(c) && getCardStarCount(c) >= 4);
      const fallback = catalog.filter((c) => c.character_id === m.id && getCardArt(c));
      const list = pool.length ? pool : fallback;
      return list[Math.floor(Math.random() * list.length)]?.id ?? null;
    });
    updateActiveDeck({
      name: getBandName(band, locale),
      cardIds: [
        chosen[1] ?? null,
        chosen[2] ?? null,
        chosen[0] ?? null,
        chosen[3] ?? null,
        chosen[4] ?? null,
      ],
    });
  };

  const randomDreamTeam = () => {
    if (!catalog?.length) return;
    const shuffledMembers = [...allMembers].sort(() => Math.random() - 0.5).slice(0, 5);
    const chosen = shuffledMembers.map((m) => {
      const pool = catalog.filter((c) => c.character_id === m.id && getCardArt(c) && getCardStarCount(c) >= 4);
      const fallback = catalog.filter((c) => c.character_id === m.id && getCardArt(c));
      const list = pool.length ? pool : fallback;
      return list[Math.floor(Math.random() * list.length)]?.id ?? null;
    });
    updateActiveDeck({
      name: locale === "en" ? "Dream Cross-Band" : locale === "ja" ? "ドリーム編成" : "跨团梦幻乐队",
      cardIds: chosen,
    });
  };

  const clearDeck = () => {
    updateActiveDeck({ cardIds: [null, null, null, null, null] });
  };

  const pickerCards = useMemo(() => {
    if (!catalog || pickerSlot === null) return [];
    const q = searchText.trim().toLowerCase();
    return catalog
      .filter((c) => {
        if (!getCardArt(c)) return false;
        if (filterBand !== "all" && c.band_folder !== filterBand) return false;
        if (filterChar !== "all" && String(c.character_id) !== filterChar) return false;
        if (filterAttr !== "all" && (c.attribute || "").toLowerCase() !== filterAttr) return false;
        if (q) {
          const hay = [c.card_name, c.card_name_jp, c.character_name_cn, c.character_name_jp, c.band]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => getCardStarCount(b) - getCardStarCount(a))
      .slice(0, 60);
  }, [catalog, pickerSlot, filterBand, filterChar, filterAttr, searchText]);

  const exportNamecardPng = async () => {
    if (exporting) return;
    setExporting(true);
    setToast("");
    try {
      const W = 1280;
      const H = 760;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Cute BanG Dream warm pink stage gradient background
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#fff5f8");
      bg.addColorStop(0.5, "#ffe4ee");
      bg.addColorStop(1, "#f2f7ff");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle polka dot pattern
      ctx.fillStyle = "rgba(255, 90, 122, 0.12)";
      for (let x = 24; x < W; x += 36) {
        for (let y = 24; y < H; y += 36) {
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Main white rounded GBP card container
      drawRoundedRect(ctx, 44, 42, W - 88, H - 84, 34);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#f2cddb";
      ctx.stroke();

      // Header ribbon
      drawRoundedRect(ctx, 76, 72, 420, 56, 28);
      ctx.fillStyle = "#ff4f7b";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(`★ ${activeDeck.name || "BanG Dream!"}`, 104, 109);

      // Total power badge top-right
      ctx.fillStyle = "#2b2233";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`综合能力  ${summary.total.toLocaleString()}`, W - 84, 104);
      ctx.fillStyle = "#d63358";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`乐队加成 +${summary.totalBonus}%`, W - 84, 132);
      ctx.textAlign = "left";

      // Draw 5 member cards
      const cardW = 212;
      const cardH = 310;
      const gap = 22;
      const startX = (W - (cardW * 5 + gap * 4)) / 2;
      const cardY = 166;

      for (let i = 0; i < 5; i++) {
        const card = slotCards[i];
        const x = startX + i * (cardW + gap);
        ctx.save();
        drawRoundedRect(ctx, x, cardY, cardW, cardH, 20);
        ctx.fillStyle = "#fff5f8";
        ctx.fill();
        ctx.clip();

        if (card) {
          const url = cardImageUrl(getCardArt(card), "mobile");
          const img = await loadImg(url);
          if (img) {
            const scale = Math.max(cardW / img.width, cardH / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, x + (cardW - dw) / 2, cardY + (cardH - dh) / 2, dw, dh);
          }
        }
        ctx.restore();

        // Card border (Leader slot #2 gets pink highlight)
        drawRoundedRect(ctx, x, cardY, cardW, cardH, 20);
        ctx.lineWidth = i === 2 ? 5 : 3;
        ctx.strokeStyle = i === 2 ? "#ff4f7b" : "#eadce5";
        ctx.stroke();

        if (i === 2) {
          drawRoundedRect(ctx, x + 56, cardY - 14, 100, 28, 14);
          ctx.fillStyle = "#ff4f7b";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 15px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("★ 队长", x + 106, cardY + 5);
          ctx.textAlign = "left";
        }

        // Member name below card
        const label = card
          ? card.character_name_cn || card.character_name_jp || card.card_name
          : "空位";
        ctx.fillStyle = "#2b2233";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label.slice(0, 10), x + cardW / 2, cardY + cardH + 30);
        ctx.fillStyle = "#d63358";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(card ? "★".repeat(getCardStarCount(card)) : "—", x + cardW / 2, cardY + cardH + 54);
        ctx.textAlign = "left";
      }

      // Footer Oshi Namecard info strip
      drawRoundedRect(ctx, 76, 566, W - 152, 114, 22);
      ctx.fillStyle = "#fff4f8";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#f2cddb";
      ctx.stroke();

      ctx.fillStyle = "#2b2233";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(`♪ 代表曲：${activeDeck.favoriteSong || "Tokimeki Experience!"}`, 104, 610);
      ctx.fillStyle = "#6b5e77";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(activeDeck.tagline || "BanG Dream! Digital Character Museum", 104, 650);

      ctx.fillStyle = "#d63358";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("BanG Dream! 数字角色博物馆 · 乐队应援名片", W - 104, 650);

      const link = document.createElement("a");
      link.download = `bangdream-formation-${activeDeckIdx + 1}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setToast(
        locale === "en"
          ? "Namecard PNG exported!"
          : locale === "ja"
            ? "応援名刺PNGを保存しました！"
            : "高清应援名片 PNG 已生成并下载！"
      );
    } catch {
      setToast("导出失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="museum-page formation-page">
      <section className="page-section relative pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="page-container">
          <BandBackButton color="#ff5a7a" fallbackHref="/" />

          {/* GBP Top Header + 5 Band Deck Tabs */}
          <div className="formation-topbar">
            <div className="formation-name-bar">
              <span className="formation-name-bar__tag">
                {locale === "en" ? "BAND" : locale === "ja" ? "バンド編成" : "乐队编成"}
              </span>
              <input
                type="text"
                value={activeDeck.name}
                maxLength={24}
                onChange={(e) => updateActiveDeck({ name: e.target.value })}
                aria-label="Band name"
                className="formation-name-input"
              />
              <button
                type="button"
                className={cn("formation-main-btn", mainDeckIdx === activeDeckIdx && "is-main")}
                onClick={() => {
                  setMainDeckIdx(activeDeckIdx);
                  persist(decks, activeDeckIdx);
                }}
              >
                ★ {mainDeckIdx === activeDeckIdx ? "主乐队" : "设为主乐队"}
              </button>
            </div>

            <div className="formation-deck-tabs" role="tablist" aria-label="Band decks">
              {decks.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={activeDeckIdx === i}
                  className={cn("formation-deck-tab", activeDeckIdx === i && "is-active")}
                  onClick={() => setActiveDeckIdx(i)}
                >
                  {locale === "en" ? `Band ${i + 1}` : locale === "ja" ? `バンド${i + 1}` : `乐队 ${i + 1}`}
                </button>
              ))}
            </div>
          </div>

          {/* Main GBP White Formation Panel */}
          <div className="formation-board">
            <div className="formation-board__top">
              {/* 5 Member Card Slots */}
              <div className="formation-slots">
                {slotCards.map((card, i) => {
                  const isLeader = i === 2;
                  const attrColor = card ? getCardAttrColor(card.attribute) : null;
                  const stars = card ? getCardStarCount(card) : 0;
                  return (
                    <button
                      key={i}
                      type="button"
                      className={cn("formation-slot", isLeader && "formation-slot--leader")}
                      onClick={() => setPickerSlot(i)}
                    >
                      {isLeader ? (
                        <span className="formation-slot__leader-tag">
                          {locale === "en" ? "LEADER" : locale === "ja" ? "リーダー" : "队长"}
                        </span>
                      ) : null}
                      <span className="formation-slot__art">
                        {card ? (
                          <AssetImage
                            src={getCardArt(card)}
                            alt={getCardName(card, locale)}
                            fill
                            variant="mobile"
                            className="object-cover"
                          />
                        ) : (
                          <span className="formation-slot__empty">+ 选择成员</span>
                        )}
                        {attrColor ? (
                          <span
                            className="formation-slot__attr"
                            style={{ background: attrColor }}
                            aria-hidden
                          />
                        ) : null}
                      </span>
                      <span className="formation-slot__foot">
                        <span className="formation-slot__name">
                          {card ? card.character_name_cn || card.character_name_jp : `槽位 ${i + 1}`}
                        </span>
                        <span className="formation-slot__stars">
                          {stars > 0 ? "★".repeat(stars) : "点击配置"}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right-Side GBP Stats Panel */}
              <div className="formation-stats">
                <div className="formation-stats__total-row">
                  <span className="formation-stats__total-label">综合能力</span>
                  <span className="formation-stats__total-val">{summary.total.toLocaleString()}</span>
                </div>
                <div className="formation-stats__row">
                  <span className="formation-stats__pill formation-stats__pill--perf">演出</span>
                  <span className="formation-stats__num">{summary.perf.toLocaleString()}</span>
                </div>
                <div className="formation-stats__row">
                  <span className="formation-stats__pill formation-stats__pill--tech">技巧</span>
                  <span className="formation-stats__num">{summary.tech.toLocaleString()}</span>
                </div>
                <div className="formation-stats__row">
                  <span className="formation-stats__pill formation-stats__pill--vis">形象</span>
                  <span className="formation-stats__num">{summary.vis.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Pink Synergy Bonus Bar */}
            <div className="formation-bonus-bar">
              <div className="formation-bonus-slots">
                {summary.slotBonuses.map((b, i) => (
                  <span key={i} className="formation-bonus-cell">
                    +{b}%
                  </span>
                ))}
              </div>
              <div className="formation-bonus-total">
                <span>乐队加成</span>
                <strong>+{summary.totalBonus}%</strong>
              </div>
            </div>

            {/* Action Buttons + Oshi Namecard Export */}
            <div className="formation-actions">
              <button type="button" className="formation-action-btn" onClick={autoRecommendBand}>
                推荐编组
              </button>
              <button type="button" className="formation-action-btn" onClick={randomDreamTeam}>
                跨团随机
              </button>
              <button type="button" className="formation-action-btn" onClick={clearDeck}>
                重置
              </button>

              <div className="formation-namecard-inputs">
                <select
                  aria-label="Favorite song"
                  className="formation-song-select"
                  value={activeDeck.favoriteSong}
                  onChange={(e) => updateActiveDeck({ favoriteSong: e.target.value })}
                >
                  <option value={activeDeck.favoriteSong}>{activeDeck.favoriteSong}</option>
                  {songs.map((s) => {
                    const title = getSongTitle(s, locale);
                    return (
                      <option key={s.id} value={title}>
                        ♪ {title}
                      </option>
                    );
                  })}
                </select>
                <input
                  type="text"
                  className="formation-tagline-input"
                  value={activeDeck.tagline}
                  maxLength={36}
                  placeholder="输入你的应援宣言…"
                  aria-label="Oshi tagline"
                  onChange={(e) => updateActiveDeck({ tagline: e.target.value })}
                />
              </div>

              <button
                type="button"
                disabled={exporting}
                className="formation-export-btn"
                onClick={() => void exportNamecardPng()}
              >
                ★ {exporting ? "生成中…" : "导出应援名片 PNG"}
              </button>
            </div>
            {toast ? <p className="formation-toast">{toast}</p> : null}
          </div>

          {/* Bottom Stage Floor: 5 Standing SD Chibi Characters on Pink Disc Pedestals */}
          <div className="formation-stage" aria-label="Standing band members">
            {slotCards.map((card, i) => (
              <div key={i} className="formation-stage__spot">
                <div className="formation-stage__chibi">
                  {card?.character_id ? (
                    <CardSdFigurePreview
                      characterId={card.character_id}
                      sdResourceName={card.sd_resource_name}
                      alt={card.character_name_cn || card.character_name_jp || ""}
                    />
                  ) : (
                    <span className="formation-stage__placeholder" aria-hidden>
                      ★
                    </span>
                  )}
                </div>
                <div className="formation-stage__disc" aria-hidden />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Card Picker Modal */}
      {pickerSlot !== null ? (
        <div
          className="card-detail-backdrop"
          onClick={() => setPickerSlot(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="选择编成卡面"
            className="formation-picker-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="formation-picker-head">
              <h3>
                选择槽位 {pickerSlot + 1} {pickerSlot === 2 ? "（队长）" : ""} 成员卡面
              </h3>
              <button
                type="button"
                className="formation-picker-close"
                aria-label={t("common.close")}
                onClick={() => setPickerSlot(null)}
              >
                ×
              </button>
            </div>

            <div className="formation-picker-filters">
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="搜索角色或卡名…"
                className="formation-picker-input"
              />
              <select
                value={filterBand}
                onChange={(e) => {
                  setFilterBand(e.target.value);
                  setFilterChar("all");
                }}
                className="formation-picker-select"
              >
                <option value="all">全部乐队</option>
                {BAND_THEMES.map((b) => (
                  <option key={b.slug} value={b.folder}>
                    {getBandName(b, locale)}
                  </option>
                ))}
              </select>
              <select
                value={filterChar}
                onChange={(e) => setFilterChar(e.target.value)}
                className="formation-picker-select"
              >
                <option value="all">全部角色</option>
                {allMembers
                  .filter((m) => filterBand === "all" || m.band_folder === filterBand)
                  .map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {getCharacterName(m, locale)}
                    </option>
                  ))}
              </select>
              <select
                value={filterAttr}
                onChange={(e) => setFilterAttr(e.target.value)}
                className="formation-picker-select"
              >
                <option value="all">全部属性</option>
                <option value="powerful">Powerful (红)</option>
                <option value="cool">Cool (蓝)</option>
                <option value="pure">Pure (绿)</option>
                <option value="happy">Happy (橙)</option>
              </select>
            </div>

            <div className="formation-picker-grid">
              <button
                type="button"
                className="formation-picker-clear"
                onClick={() => setSlotCard(pickerSlot, null)}
              >
                清空此槽位
              </button>
              {pickerCards.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="formation-picker-card"
                  onClick={() => setSlotCard(pickerSlot, c.id)}
                >
                  <span className="formation-picker-card__art">
                    <AssetImage
                      src={getCardArt(c)}
                      alt={getCardName(c, locale)}
                      fill
                      variant="thumb"
                      className="object-cover"
                    />
                  </span>
                  <span className="formation-picker-card__meta">
                    <strong>{c.character_name_cn || c.character_name_jp}</strong>
                    <span>{"★".repeat(getCardStarCount(c))}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
