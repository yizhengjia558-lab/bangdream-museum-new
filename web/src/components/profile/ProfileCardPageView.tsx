"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from "react";
import Link from "next/link";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { useMusicPlayer } from "@/components/music/MusicPlayerProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cardImageUrl } from "@/lib/card-image";
import { fetchCardsCatalog, getCharacterSummaries } from "@/lib/data";
import type { CardData } from "@/lib/data-types";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import { BAND_THEMES, getBandBySlug } from "@/lib/themes";
import { cn } from "@/lib/utils";

const PROFILE_STORAGE_KEY = "bd-profile-card-v1";
const FORMATION_STORAGE_KEY = "bd-formations-v1";
const GACHA_STORAGE_KEY = "bd-gacha-stats-v1";

const BACKUP_KEYS = [
  "bd-favorites-v2",
  "bd-favorites-v1",
  "bd-music-favorites-v1",
  "bd-formations-v1",
  "bd-gacha-stats-v1",
  "bd-birthday-wishes-v1",
  "bd-profile-card-v1",
  "bd-theme",
  "bd-oshi-band",
  "bd-locale",
] as const;

type Orientation = "landscape" | "portrait";
type CardThemeStyle = "auto" | "cream" | "night";

interface ProfileDraft {
  nickname: string;
  playerId: string;
  server: "国服" | "日服" | "国际服";
  oshiBandSlug: string;
  oshiCharId: string;
  favoriteSong: string;
  bio: string;
  cardStyle: CardThemeStyle;
}

const DEFAULT_DRAFT: ProfileDraft = {
  nickname: "邦邦人",
  playerId: "100284920",
  server: "国服",
  oshiBandSlug: "poppin-party",
  oshiCharId: "1",
  favoriteSong: "Tokimeki Experience!",
  bio: "キラキラドキドキ，和最爱的乐队一起站在舞台上！",
  cardStyle: "auto",
};

function getCardArt(card: CardData | null): string {
  if (!card) return "";
  return card.trained_file || card.trained_image || card.untrained_file || card.untrained_image || "";
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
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

export function ProfileCardPageView() {
  const { locale } = useLocale();
  const { theme, oshiBand } = useTheme();
  const { count: favCardCount } = useFavorites();
  const { favoriteIds: favSongIds } = useMusicPlayer();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState<ProfileDraft>(DEFAULT_DRAFT);
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [mainDeckIds, setMainDeckIds] = useState<Array<string | null>>([]);
  const [mainDeckName, setMainDeckName] = useState("");
  const [gachaStats, setGachaStats] = useState({ total: 0, s5: 0, s4: 0 });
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
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
        if (savedProfile) {
          const parsed = JSON.parse(savedProfile) as Partial<ProfileDraft>;
          setDraft((prev) => ({ ...prev, ...parsed }));
        } else if (oshiBand !== "default") {
          setDraft((prev) => ({ ...prev, oshiBandSlug: oshiBand }));
        }
      } catch {
        /* ignore */
      }

      try {
        const rawForm = localStorage.getItem(FORMATION_STORAGE_KEY);
        if (rawForm) {
          const parsed = JSON.parse(rawForm) as {
            mainDeck?: number;
            decks?: Array<{ name?: string; cardIds?: Array<string | null>; favoriteSong?: string }>;
          };
          const idx = typeof parsed.mainDeck === "number" ? parsed.mainDeck : 0;
          const deck = parsed.decks?.[idx] ?? parsed.decks?.[0];
          if (deck?.cardIds) setMainDeckIds(deck.cardIds.slice(0, 5));
          if (deck?.name) setMainDeckName(deck.name);
        }
      } catch {
        /* ignore */
      }

      try {
        const rawGacha = localStorage.getItem(GACHA_STORAGE_KEY);
        if (rawGacha) {
          const parsed = JSON.parse(rawGacha) as { total?: number; s5?: number; s4?: number };
          setGachaStats({
            total: parsed.total ?? 0,
            s5: parsed.s5 ?? 0,
            s4: parsed.s4 ?? 0,
          });
        }
      } catch {
        /* ignore */
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [oshiBand]);

  const updateDraft = (patch: Partial<ProfileDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2800);
  };

  const selectedBand = useMemo(
    () => getBandBySlug(draft.oshiBandSlug) ?? BAND_THEMES[0],
    [draft.oshiBandSlug]
  );

  const selectedChar = useMemo(
    () => allMembers.find((m) => String(m.id) === draft.oshiCharId) ?? allMembers[0],
    [allMembers, draft.oshiCharId]
  );

  const formationCards = useMemo<Array<CardData | null>>(() => {
    if (!catalog) return [null, null, null, null, null];
    const byId = new Map(catalog.map((c) => [c.id, c]));
    if (mainDeckIds.some(Boolean)) {
      return [0, 1, 2, 3, 4].map((i) => {
        const id = mainDeckIds[i];
        return id ? byId.get(id) ?? null : null;
      });
    }
    const bandMembers = allMembers.filter((m) => m.band_folder === selectedBand.folder).slice(0, 5);
    return [0, 1, 2, 3, 4].map((i) => {
      const m = bandMembers[i];
      if (!m) return null;
      return catalog.find((c) => c.character_id === m.id && getCardArt(c)) ?? null;
    });
  }, [catalog, mainDeckIds, allMembers, selectedBand.folder]);

  const effectiveDark =
    draft.cardStyle === "night" || (draft.cardStyle === "auto" && theme === "dark");

  const accentColor = selectedBand.colors.primary;
  const accentSecondary = selectedBand.colors.secondary;

  const exportCardPng = async () => {
    setExporting(true);
    try {
      const isPortrait = orientation === "portrait";
      const W = isPortrait ? 900 : 1280;
      const H = isPortrait ? 1360 : 720;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      // Background gradient
      const bg = ctx.createLinearGradient(0, 0, W, H);
      if (effectiveDark) {
        bg.addColorStop(0, "#191228");
        bg.addColorStop(0.55, "#231838");
        bg.addColorStop(1, "#161124");
      } else {
        bg.addColorStop(0, "#fff6fa");
        bg.addColorStop(0.55, "#fffafd");
        bg.addColorStop(1, "#f2f6ff");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft theme glows
      const glow1 = ctx.createRadialGradient(W * 0.16, H * 0.12, 10, W * 0.16, H * 0.12, W * 0.45);
      glow1.addColorStop(0, `${accentColor}44`);
      glow1.addColorStop(1, "transparent");
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, W, H);

      const glow2 = ctx.createRadialGradient(W * 0.86, H * 0.88, 10, W * 0.86, H * 0.88, W * 0.42);
      glow2.addColorStop(0, `${accentSecondary}33`);
      glow2.addColorStop(1, "transparent");
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, W, H);

      // Outer rounded frame
      const pad = isPortrait ? 44 : 40;
      drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 34);
      ctx.fillStyle = effectiveDark ? "rgba(28, 20, 44, 0.88)" : "rgba(255, 255, 255, 0.92)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = accentColor;
      ctx.stroke();

      const inkMain = effectiveDark ? "#fff8fc" : "#2b2233";
      const inkSoft = effectiveDark ? "#c8bdd6" : "#675b70";
      const chipBg = effectiveDark ? "rgba(255,255,255,0.08)" : "rgba(43,34,51,0.05)";

      // Top header badge
      drawRoundedRect(ctx, pad + 36, pad + 32, 230, 38, 19);
      ctx.fillStyle = accentColor;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText("★ BANG DREAM! 名片", pad + 56, pad + 57);

      // Server pill
      drawRoundedRect(ctx, W - pad - 150, pad + 32, 114, 38, 19);
      ctx.fillStyle = chipBg;
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.font = "bold 17px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(draft.server, W - pad - 93, pad + 57);
      ctx.textAlign = "left";

      // Nickname & ID
      const infoTop = pad + 124;
      ctx.fillStyle = inkMain;
      ctx.font = `900 ${isPortrait ? 48 : 44}px sans-serif`;
      ctx.fillText(draft.nickname || "邦邦人", pad + 36, infoTop);

      ctx.fillStyle = inkSoft;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(
        `ID: ${draft.playerId || "—"}   ·   主推乐队: ${getBandName(selectedBand, locale)}   ·   最爱角色: ${selectedChar ? getCharacterName(selectedChar, locale) : "—"}`,
        pad + 36,
        infoTop + 42
      );

      // Stat pills row
      const statsY = infoTop + 74;
      const stats = [
        { label: "收藏卡面", value: `${favCardCount}` },
        { label: "收藏曲目", value: `${favSongIds.length}` },
        { label: "模拟抽卡", value: `${gachaStats.total} 抽` },
        { label: "出货 5★/4★", value: `${gachaStats.s5} / ${gachaStats.s4}` },
      ];
      const statGap = 16;
      const statW = (W - pad * 2 - 72 - statGap * (stats.length - 1)) / stats.length;
      stats.forEach((st, idx) => {
        const sx = pad + 36 + idx * (statW + statGap);
        drawRoundedRect(ctx, sx, statsY, statW, 74, 16);
        ctx.fillStyle = chipBg;
        ctx.fill();
        ctx.fillStyle = inkSoft;
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(st.label, sx + 18, statsY + 28);
        ctx.fillStyle = accentColor;
        ctx.font = "900 24px sans-serif";
        ctx.fillText(st.value, sx + 18, statsY + 58);
      });

      // 5-member formation strip
      const formY = statsY + 104;
      ctx.fillStyle = inkMain;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`♪ 主编成阵容 · ${mainDeckName || getBandName(selectedBand, locale)}`, pad + 36, formY);

      const cardGap = isPortrait ? 14 : 20;
      const availW = W - pad * 2 - 72;
      const cardW = (availW - cardGap * 4) / 5;
      const cardH = isPortrait ? cardW * 1.15 : 196;
      const cardY = formY + 20;

      for (let i = 0; i < 5; i++) {
        const c = formationCards[i];
        const x = pad + 36 + i * (cardW + cardGap);
        ctx.save();
        drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
        ctx.fillStyle = chipBg;
        ctx.fill();
        ctx.clip();
        if (c) {
          const url = cardImageUrl(getCardArt(c), "mobile");
          const img = await loadImg(url);
          if (img) {
            const scale = Math.max(cardW / img.width, cardH / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, x + (cardW - dw) / 2, cardY + (cardH - dh) / 2, dw, dh);
          }
        }
        ctx.restore();

        drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
        ctx.lineWidth = i === 2 ? 5 : 3;
        ctx.strokeStyle = i === 2 ? accentColor : `${accentColor}77`;
        ctx.stroke();

        if (i === 2) {
          drawRoundedRect(ctx, x + cardW / 2 - 36, cardY - 12, 72, 24, 12);
          ctx.fillStyle = accentColor;
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 13px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("队长", x + cardW / 2, cardY + 5);
          ctx.textAlign = "left";
        }
      }

      // Bottom bio & song box
      const bioY = cardY + cardH + (isPortrait ? 44 : 28);
      const bioH = H - pad - 34 - bioY;
      drawRoundedRect(ctx, pad + 36, bioY, availW, Math.max(92, bioH), 20);
      ctx.fillStyle = chipBg;
      ctx.fill();

      ctx.fillStyle = accentColor;
      ctx.font = "bold 19px sans-serif";
      ctx.fillText(`♫ 代表曲：${draft.favoriteSong || "Tokimeki Experience!"}`, pad + 60, bioY + 38);

      ctx.fillStyle = inkMain;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText((draft.bio || "").slice(0, isPortrait ? 34 : 52), pad + 60, bioY + 76);

      ctx.fillStyle = inkSoft;
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("BanG Dream! 数字角色博物馆 · 个人应援名片", W - pad - 56, H - pad - 52);
      ctx.textAlign = "left";

      const link = document.createElement("a");
      link.download = `bangdream-profile-${orientation}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      flashToast(orientation === "portrait" ? "竖版高清名片 PNG 已导出！" : "横版高清名片 PNG 已导出！");
    } catch {
      flashToast("导出失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  };

  const exportFullBackup = () => {
    try {
      const payload: Record<string, string> = {};
      for (const key of BACKUP_KEYS) {
        const val = localStorage.getItem(key);
        if (val !== null) payload[key] = val;
      }
      const blob = new Blob(
        [
          JSON.stringify(
            {
              app: "bangdream-museum",
              version: 1,
              exportedAt: new Date().toISOString(),
              storage: payload,
            },
            null,
            2
          ),
        ],
        { type: "application/json" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bangdream-museum-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flashToast(`已导出全站存档备份（含 ${Object.keys(payload).length} 项数据）`);
    } catch {
      flashToast("备份导出失败");
    }
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { storage?: Record<string, string> };
      const storage = parsed?.storage;
      if (!storage || typeof storage !== "object") {
        flashToast("文件格式无效，请选择本网站导出的 JSON 备份");
        return;
      }
      let restored = 0;
      for (const key of BACKUP_KEYS) {
        if (typeof storage[key] === "string") {
          localStorage.setItem(key, storage[key]);
          restored += 1;
        }
      }
      flashToast(`已恢复 ${restored} 项全站数据，即将刷新生效…`);
      window.setTimeout(() => window.location.reload(), 900);
    } catch {
      flashToast("导入失败：JSON 解析出错");
    } finally {
      e.target.value = "";
    }
  };

  const previewStyle = {
    ["--prof-accent" as string]: accentColor,
    ["--prof-accent-2" as string]: accentSecondary,
  } as CSSProperties;

  return (
    <div className="museum-page profile-page">
      <BandBackButton color={accentColor} fallbackHref="/" />

      <section className="page-section relative pt-24 pb-16 sm:pt-28">
        <div className="page-container">
          <div className="profile-head">
            <div>
              <h1 className="profile-title">我的邦邦名片 & 全站存档中心</h1>
              <p className="profile-sub">
                整合你的主推乐队、主编成阵容与馆藏数据，一键导出横版 / 竖版高清应援名片 PNG，或备份全站存档。
              </p>
            </div>
            <div className="profile-head__actions">
              <button
                type="button"
                className={cn("profile-seg-btn", orientation === "landscape" && "is-active")}
                onClick={() => setOrientation("landscape")}
              >
                横版 (16:9)
              </button>
              <button
                type="button"
                className={cn("profile-seg-btn", orientation === "portrait" && "is-active")}
                onClick={() => setOrientation("portrait")}
              >
                竖版 (朋友圈/小红书)
              </button>
            </div>
          </div>

          {toast ? (
            <div className="profile-toast" role="status">
              {toast}
            </div>
          ) : null}

          <div className="profile-layout">
            {/* Live Card Preview */}
            <div className="profile-preview-col">
              <div
                className={cn(
                  "profile-card-canvas",
                  orientation === "portrait" && "is-portrait",
                  effectiveDark && "is-dark"
                )}
                style={previewStyle}
              >
                <div className="profile-card__top">
                  <span className="profile-card__badge">★ BANG DREAM! 名片</span>
                  <span className="profile-card__server">{draft.server}</span>
                </div>

                <div className="profile-card__identity">
                  <strong className="profile-card__nick">{draft.nickname || "邦邦人"}</strong>
                  <p className="profile-card__meta">
                    ID: {draft.playerId || "—"} · 主推：{getBandName(selectedBand, locale)} · 最爱：
                    {selectedChar ? getCharacterName(selectedChar, locale) : "—"}
                  </p>
                </div>

                <div className="profile-card__stats">
                  <div className="profile-card__stat">
                    <span>收藏卡面</span>
                    <strong>{favCardCount}</strong>
                  </div>
                  <div className="profile-card__stat">
                    <span>收藏曲目</span>
                    <strong>{favSongIds.length}</strong>
                  </div>
                  <div className="profile-card__stat">
                    <span>模拟抽卡</span>
                    <strong>{gachaStats.total}</strong>
                  </div>
                  <div className="profile-card__stat">
                    <span>5★ / 4★</span>
                    <strong>
                      {gachaStats.s5}/{gachaStats.s4}
                    </strong>
                  </div>
                </div>

                <div className="profile-card__deck-label">
                  ♪ 主编成阵容 · {mainDeckName || getBandName(selectedBand, locale)}
                </div>
                <div className="profile-card__deck">
                  {formationCards.map((c, idx) => (
                    <div
                      key={idx}
                      className={cn("profile-card__slot", idx === 2 && "is-leader")}
                    >
                      {idx === 2 ? <span className="profile-card__leader-tag">队长</span> : null}
                      {c ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cardImageUrl(getCardArt(c), "mobile")}
                          alt={c.character_name_cn || c.card_name}
                          className="profile-card__slot-img"
                        />
                      ) : (
                        <span className="profile-card__slot-empty">★</span>
                      )}
                    </div>
                  ))}
                </div>

                <div className="profile-card__bio-box">
                  <div className="profile-card__song">♫ {draft.favoriteSong || "Tokimeki Experience!"}</div>
                  <p className="profile-card__bio">{draft.bio}</p>
                </div>
              </div>

              <div className="profile-export-bar">
                <button
                  type="button"
                  className="profile-primary-btn"
                  disabled={exporting}
                  onClick={exportCardPng}
                >
                  {exporting
                    ? "正在生成高清 PNG…"
                    : orientation === "portrait"
                      ? "导出竖版高清名片 PNG (900×1360)"
                      : "导出横版高清名片 PNG (1280×720)"}
                </button>
                <Link href="/formation/" className="profile-secondary-btn">
                  去修改主编成 →
                </Link>
              </div>
            </div>

            {/* Editor & Full Site Backup Panel */}
            <div className="profile-editor-col">
              <div className="profile-panel">
                <h2 className="profile-panel__title">名片信息定制</h2>
                <div className="profile-form-grid">
                  <label className="profile-field">
                    <span>昵称</span>
                    <input
                      type="text"
                      maxLength={18}
                      value={draft.nickname}
                      onChange={(e) => updateDraft({ nickname: e.target.value })}
                    />
                  </label>
                  <label className="profile-field">
                    <span>玩家 ID</span>
                    <input
                      type="text"
                      maxLength={20}
                      value={draft.playerId}
                      onChange={(e) => updateDraft({ playerId: e.target.value })}
                    />
                  </label>
                  <label className="profile-field">
                    <span>常驻服务器</span>
                    <select
                      value={draft.server}
                      onChange={(e) =>
                        updateDraft({ server: e.target.value as ProfileDraft["server"] })
                      }
                    >
                      <option value="国服">国服</option>
                      <option value="日服">日服</option>
                      <option value="国际服">国际服</option>
                    </select>
                  </label>
                  <label className="profile-field">
                    <span>名片风格</span>
                    <select
                      value={draft.cardStyle}
                      onChange={(e) =>
                        updateDraft({ cardStyle: e.target.value as CardThemeStyle })
                      }
                    >
                      <option value="auto">跟随当前深浅色</option>
                      <option value="cream">柔和奶油浅色</option>
                      <option value="night">暗夜星光深色</option>
                    </select>
                  </label>
                  <label className="profile-field">
                    <span>主推乐队</span>
                    <select
                      value={draft.oshiBandSlug}
                      onChange={(e) => updateDraft({ oshiBandSlug: e.target.value })}
                    >
                      {BAND_THEMES.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {getBandName(b, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="profile-field">
                    <span>最爱角色</span>
                    <select
                      value={draft.oshiCharId}
                      onChange={(e) => updateDraft({ oshiCharId: e.target.value })}
                    >
                      {allMembers.map((m) => (
                        <option key={m.id} value={String(m.id)}>
                          {getCharacterName(m, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="profile-field profile-field--full">
                    <span>代表曲目</span>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.favoriteSong}
                      onChange={(e) => updateDraft({ favoriteSong: e.target.value })}
                    />
                  </label>
                  <label className="profile-field profile-field--full">
                    <span>应援宣言</span>
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.bio}
                      onChange={(e) => updateDraft({ bio: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="profile-panel">
                <h2 className="profile-panel__title">全站存档一键备份与恢复</h2>
                <p className="profile-panel__desc">
                  打包导出你在本站的全部收藏卡面、收藏歌曲、40 组乐队编成、抽卡统计、生日祝福与个人名片设置，换手机或清缓存也不怕丢数据。
                </p>
                <div className="profile-backup-actions">
                  <button
                    type="button"
                    className="profile-primary-btn"
                    onClick={exportFullBackup}
                  >
                    导出全站存档 JSON
                  </button>
                  <button
                    type="button"
                    className="profile-secondary-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    导入存档恢复
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={handleImportBackup}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
