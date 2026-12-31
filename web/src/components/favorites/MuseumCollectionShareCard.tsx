"use client";

import { useMemo, useRef, useState } from "react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useCollection } from "@/components/collection/CollectionProvider";
import { useMusicPlayer } from "@/components/music/MusicPlayerProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES, getBandByFolder, getBandByName } from "@/lib/themes";
import { getBandName } from "@/lib/i18n/display";
import type { CardData } from "@/lib/data-types";

interface FullBackupPayload {
  v: 3;
  exportedAt: string;
  favorites: {
    keys: string[];
    records: unknown[];
  };
  collection: {
    owned: string[];
    wishlist: string[];
  };
  songs: number[];
}

function encodeShareCode(payload: FullBackupPayload): string {
  const compact = {
    v: 3,
    f: payload.favorites.keys,
    o: payload.collection.owned,
    w: payload.collection.wishlist,
    s: payload.songs,
  };
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return `BDM3:${btoa(bin)}`;
}

function decodeBackupInput(raw: string): {
  keys: string[];
  records: unknown[];
  owned: string[];
  wishlist: string[];
  songs: number[];
} {
  const text = raw.trim();
  if (text.startsWith("BDM3:")) {
    const bin = atob(text.slice(5));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const compact = JSON.parse(new TextDecoder().decode(bytes)) as {
      f?: string[];
      o?: string[];
      w?: string[];
      s?: number[];
    };
    return {
      keys: Array.isArray(compact.f) ? compact.f.filter((x) => typeof x === "string") : [],
      records: [],
      owned: Array.isArray(compact.o) ? compact.o.filter((x) => typeof x === "string") : [],
      wishlist: Array.isArray(compact.w) ? compact.w.filter((x) => typeof x === "string") : [],
      songs: Array.isArray(compact.s) ? compact.s.filter((x) => typeof x === "number") : [],
    };
  }
  const parsed = JSON.parse(text) as Partial<FullBackupPayload> & {
    keys?: string[];
    records?: unknown[];
    owned?: string[];
    wishlist?: string[];
    songs?: number[];
  };
  return {
    keys: Array.isArray(parsed.favorites?.keys)
      ? parsed.favorites.keys
      : Array.isArray(parsed.keys)
        ? parsed.keys
        : [],
    records: Array.isArray(parsed.favorites?.records)
      ? parsed.favorites.records
      : Array.isArray(parsed.records)
        ? parsed.records
        : [],
    owned: Array.isArray(parsed.collection?.owned)
      ? parsed.collection.owned
      : Array.isArray(parsed.owned)
        ? parsed.owned
        : [],
    wishlist: Array.isArray(parsed.collection?.wishlist)
      ? parsed.collection.wishlist
      : Array.isArray(parsed.wishlist)
        ? parsed.wishlist
        : [],
    songs: Array.isArray(parsed.songs) ? parsed.songs.filter((x) => typeof x === "number") : [],
  };
}

export function MuseumCollectionShareCard({ catalog }: { catalog: CardData[] | null }) {
  const { locale } = useLocale();
  const { favorites, records, importFavorites } = useFavorites();
  const { owned, wishlist, importCollection } = useCollection();
  const { favoriteIds, isSongFavorite, toggleSongFavorite } = useMusicPlayer();

  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const summary = useMemo(() => {
    const ownedSet = new Set(owned);
    const favCardIdSet = new Set(favorites.map((k) => k.replace(/-(untrained|trained)$/, "")));
    const allCards = catalog || [];
    const bandStats = BAND_THEMES.map((band) => {
      const bandCards = allCards.filter(
        (c) => getBandByFolder(c.band_folder || "")?.slug === band.slug || getBandByName(c.band || "")?.slug === band.slug
      );
      const total = bandCards.length;
      const ownedInBand = bandCards.filter((c) => ownedSet.has(c.id)).length;
      const favInBand = bandCards.filter((c) => favCardIdSet.has(c.id)).length;
      const percent = total > 0 ? Math.round((ownedInBand / total) * 100) : 0;
      return { band, total, ownedInBand, favInBand, percent };
    });

    // Top favorite band & character
    const topBand =
      [...bandStats].sort((a, b) => b.ownedInBand + b.favInBand * 2 - (a.ownedInBand + a.favInBand * 2))[0] || null;

    const charCounts = new Map<string, number>();
    for (const c of allCards) {
      const score = (ownedSet.has(c.id) ? 1 : 0) + (favCardIdSet.has(c.id) ? 2 : 0);
      if (score > 0 && (c.character_name_cn || c.character_name_jp)) {
        const name = locale === "ja" ? c.character_name_jp || c.character_name_cn || "" : c.character_name_cn || c.character_name_jp || "";
        if (name) charCounts.set(name, (charCounts.get(name) || 0) + score);
      }
    }
    const topCharacter = [...charCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

    const totalCatalog = allCards.length;
    const overallPercent = totalCatalog > 0 ? ((owned.length / totalCatalog) * 100).toFixed(1) : "0.0";

    return { bandStats, topBand, topCharacter, totalCatalog, overallPercent };
  }, [catalog, owned, favorites, locale]);

  const makePayload = (): FullBackupPayload => ({
    v: 3,
    exportedAt: new Date().toISOString(),
    favorites: { keys: favorites, records },
    collection: { owned, wishlist },
    songs: favoriteIds,
  });

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(makePayload(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bangdream-museum-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(locale === "en" ? "JSON backup downloaded." : "已下载完整 JSON 备份文件！");
  };

  const handleCopyShareCode = async () => {
    const code = encodeShareCode(makePayload());
    try {
      await navigator.clipboard.writeText(code);
      setStatusMsg(locale === "en" ? "Share code copied to clipboard!" : "紧凑分享码已复制到剪贴板，可粘贴到新设备导入！");
    } catch {
      setCodeInput(code);
      setStatusMsg(locale === "en" ? "Share code generated below." : "已生成分享码，请手动复制下方文本框内容。");
    }
  };

  const applyImportText = (raw: string) => {
    try {
      const data = decodeBackupInput(raw);
      const addedFav = data.keys.length
        ? importFavorites({
            v: 2,
            keys: data.keys,
            records: data.records as typeof records,
            updatedAt: Date.now(),
          })
        : 0;
      const { ownedAdded, wishlistAdded } = importCollection({
        owned: data.owned,
        wishlist: data.wishlist,
      });
      let addedSongs = 0;
      for (const sid of new Set(data.songs)) {
        if (!isSongFavorite(sid)) {
          toggleSongFavorite(sid);
          addedSongs += 1;
        }
      }
      setStatusMsg(
        locale === "en"
          ? `Imported +${addedFav} favorites, +${ownedAdded} owned, +${wishlistAdded} wishlist, +${addedSongs} songs.`
          : `导入成功：新增收藏卡 ${addedFav}、拥有卡 ${ownedAdded}、心愿单 ${wishlistAdded}、收藏曲 ${addedSongs}`
      );
      setCodeInput("");
    } catch {
      setStatusMsg(locale === "en" ? "Invalid JSON or share code." : "导入失败：JSON 或分享码格式无效，请检查内容。");
    }
  };

  const generatePoster = () => {
    const canvas = document.createElement("canvas");
    const W = 1200;
    const H = 760;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#191326");
    bg.addColorStop(0.55, "#261938");
    bg.addColorStop(1, "#331934");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative glow
    const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 420);
    glow.addColorStop(0, "rgba(255, 90, 122, 0.28)");
    glow.addColorStop(1, "rgba(255, 90, 122, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = "#ff8fab";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("★ BANG DREAM! DIGITAL MUSEUM", 56, 66);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 38px sans-serif";
    ctx.fillText(
      locale === "en" ? "My Museum Collection Card" : locale === "ja" ? "マイミュージアム図鑑カード" : "我的邦邦博物馆馆藏统计图",
      56,
      118
    );

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "500 16px sans-serif";
    ctx.fillText(new Date().toISOString().slice(0, 10), W - 170, 66);

    // Top 4 KPI boxes
    const kpis = [
      { label: locale === "en" ? "Owned Cards" : "拥有卡牌", val: `${owned.length}`, sub: `${summary.overallPercent}%` },
      { label: locale === "en" ? "Favorite Cards" : "推卡收藏", val: `${favorites.length}`, sub: `Wishlist ${wishlist.length}` },
      { label: locale === "en" ? "Favorite Songs" : "收藏曲目", val: `${favoriteIds.length}`, sub: "GBP Music" },
      {
        label: locale === "en" ? "Oshi / Top Band" : "本命角色 / 乐队",
        val: summary.topCharacter,
        sub: summary.topBand ? getBandName(summary.topBand.band, locale) : "—",
      },
    ];

    kpis.forEach((k, idx) => {
      const x = 56 + idx * 276;
      const y = 152;
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.strokeStyle = "rgba(255, 168, 198, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, 258, 114, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.68)";
      ctx.font = "600 15px sans-serif";
      ctx.fillText(k.label, x + 20, y + 34);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 30px sans-serif";
      ctx.fillText(k.val.slice(0, 10), x + 20, y + 74);

      ctx.fillStyle = "#ff9bb5";
      ctx.font = "600 14px sans-serif";
      ctx.fillText(k.sub.slice(0, 18), x + 20, y + 98);
    });

    // Band progress bars (2 columns x 4 rows)
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 20px sans-serif";
    ctx.fillText(locale === "en" ? "Band Collection Progress" : "各乐队收集进度", 56, 316);

    summary.bandStats.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 56 + col * 556;
      const y = 342 + row * 90;

      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.beginPath();
      ctx.roundRect(x, y, 532, 74, 14);
      ctx.fill();

      ctx.fillStyle = item.band.colors.primary;
      ctx.beginPath();
      ctx.arc(x + 24, y + 26, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 17px sans-serif";
      ctx.fillText(getBandName(item.band, locale), x + 40, y + 32);

      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "600 14px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`${item.ownedInBand} / ${item.total} (${item.percent}%)`, x + 512, y + 32);
      ctx.textAlign = "left";

      // Progress bar track
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.roundRect(x + 20, y + 48, 492, 12, 6);
      ctx.fill();

      // Progress bar fill
      const fillW = Math.max(item.ownedInBand > 0 ? 12 : 0, Math.round((492 * item.percent) / 100));
      if (fillW > 0) {
        ctx.fillStyle = item.band.colors.primary;
        ctx.beginPath();
        ctx.roundRect(x + 20, y + 48, fillW, 12, 6);
        ctx.fill();
      }
    });

    // Footer
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "500 14px sans-serif";
    ctx.fillText("Generated by BanG Dream! Digital Character Museum", 56, H - 24);

    setPosterUrl(canvas.toDataURL("image/png"));
    setShareModalOpen(true);
  };

  return (
    <div className="museum-card-panel mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
            {locale === "en" ? "Collection Backup & Museum Share Card" : locale === "ja" ? "コレクション移行 & 統計カード" : "推卡/馆藏数据备份 & 分享统计图"}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "en"
              ? `Owned ${owned.length} · Wishlist ${wishlist.length} · Favorites ${favorites.length} · Songs ${favoriteIds.length}`
              : `已拥有 ${owned.length} 张 · 心愿单 ${wishlist.length} 张 · 推卡收藏 ${favorites.length} 张 · 收藏曲 ${favoriteIds.length} 首`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="museum-pill-btn museum-pill-btn--primary" onClick={generatePoster}>
            {locale === "en" ? "Generate Stats Card" : "生成馆藏统计图"}
          </button>
          <button type="button" className="museum-pill-btn" onClick={handleCopyShareCode}>
            {locale === "en" ? "Copy Share Code" : "复制分享码"}
          </button>
          <button type="button" className="museum-pill-btn" onClick={handleDownloadJson}>
            {locale === "en" ? "Export JSON" : "导出 JSON"}
          </button>
          <button type="button" className="museum-pill-btn" onClick={() => fileInputRef.current?.click()}>
            {locale === "en" ? "Import JSON" : "导入 JSON"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              file.text().then((txt) => applyImportText(txt));
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          placeholder={
            locale === "en"
              ? "Paste BDM3:... share code or JSON to restore owned/wishlist/favorites"
              : "粘贴 BDM3:... 分享码或 JSON 文本，一键合并恢复收藏与拥有记录..."
          }
          className="events-filter-bar__input !h-9 flex-1"
        />
        <button
          type="button"
          disabled={!codeInput.trim()}
          className="museum-pill-btn"
          onClick={() => applyImportText(codeInput)}
        >
          {locale === "en" ? "Restore Code" : "恢复分享码"}
        </button>
      </div>

      {statusMsg && <p className="text-xs font-bold text-[var(--brand-pink-ink)]">{statusMsg}</p>}

      {shareModalOpen && posterUrl && (
        <div className="chart-preview-backdrop" role="dialog" aria-modal="true" onClick={() => setShareModalOpen(false)}>
          <div className="chart-preview-modal !max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-[var(--text-primary)]">
                {locale === "en" ? "My BanG Dream! Museum Collection Card" : "我的邦邦博物馆馆藏统计图"}
              </h4>
              <div className="flex items-center gap-2">
                <a
                  href={posterUrl}
                  download={`bangdream-museum-card-${new Date().toISOString().slice(0, 10)}.png`}
                  className="museum-pill-btn museum-pill-btn--primary"
                >
                  {locale === "en" ? "Download PNG" : "保存高清 PNG"}
                </a>
                <button type="button" className="museum-pill-btn" onClick={() => setShareModalOpen(false)}>
                  ✕
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterUrl} alt="Museum Collection Poster" className="w-full rounded-2xl border border-black/10 shadow-lg" />
          </div>
        </div>
      )}
    </div>
  );
}
