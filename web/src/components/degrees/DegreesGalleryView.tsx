"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { getBestdoriAssetProxyUrl, hasSameOriginAssetProxy } from "@/lib/live2d-proxy";
import { assetUrl, cn } from "@/lib/utils";

type DegreeType = "event_point" | "score_ranking" | "try_clear" | "normal";

interface DegreeEntry {
  id: number;
  type: DegreeType;
  rank: string;
  name: { zh: string; ja: string; en: string };
  cn: string | null;
  jp: string | null;
  tw: string | null;
  en: string | null;
  icon?: string;
}

const STORAGE_KEY = "bd-dual-degrees-v1";

function resolveAsset(relPath: string): string {
  if (hasSameOriginAssetProxy()) {
    const proxied = getBestdoriAssetProxyUrl(relPath);
    if (proxied) return proxied;
  }
  return `https://bestdori.com/assets/${relPath}`;
}

function getDegreeCandidates(d: DegreeEntry, server: "cn" | "jp"): string[] {
  const order: Array<"cn" | "tw" | "jp" | "en"> =
    server === "cn" ? ["cn", "tw", "jp", "en"] : ["jp", "cn", "tw", "en"];
  const urls: string[] = [];
  for (const srv of order) {
    const file = d[srv];
    if (file) {
      urls.push(resolveAsset(`${srv}/thumb/degree_rip/${file}.png`));
    }
  }
  return urls;
}

function rankBadgeLabel(rank: string): string {
  if (!rank || rank === "none") return "";
  if (rank === "1") return "TOP 1";
  if (rank === "10") return "TOP 10";
  if (rank === "100") return "TOP 100";
  if (rank === "1000") return "TOP 1000";
  if (rank === "grade_platinum") return "白金";
  if (rank === "grade_gold") return "黄金";
  if (rank === "grade_silver") return "白银";
  if (rank === "extra") return "EX";
  if (rank === "normal") return "普通";
  return rank;
}

function handleDegreeFallback(e: React.SyntheticEvent<HTMLImageElement>, candidates: string[]) {
  const img = e.currentTarget;
  const idx = Number(img.dataset.fbIdx || "0") + 1;
  if (idx < candidates.length) {
    img.dataset.fbIdx = String(idx);
    img.src = candidates[idx];
  } else if (idx === candidates.length && candidates[0]?.startsWith("http")) {
    img.dataset.fbIdx = String(idx);
    img.src = `https://images.weserv.nl/?url=${encodeURIComponent(candidates[0].replace(/^https?:\/\//, ""))}`;
  }
}

export function DegreesGalleryView() {
  const { locale } = useLocale();
  const [degrees, setDegrees] = useState<DegreeEntry[] | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | DegreeType>("all");
  const [rankFilter, setRankFilter] = useState<string>("all");
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(48);
  const [slotLeft, setSlotLeft] = useState<DegreeEntry | null>(null);
  const [slotRight, setSlotRight] = useState<DegreeEntry | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(assetUrl("/data/degrees.json"))
      .then((r) => r.json())
      .then((data: DegreeEntry[]) => {
        if (cancelled) return;
        setDegrees(data);
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as { leftId?: number; rightId?: number };
            const byId = new Map(data.map((d) => [d.id, d]));
            if (parsed.leftId && byId.has(parsed.leftId)) setSlotLeft(byId.get(parsed.leftId)!);
            if (parsed.rightId && byId.has(parsed.rightId)) setSlotRight(byId.get(parsed.rightId)!);
            return;
          }
        } catch {
          /* ignore */
        }
        // Default preview pair: first Top 100 event badge + first EX/try badge
        const defLeft = data.find((d) => d.type === "event_point" && d.rank === "100") || data[0] || null;
        const defRight = data.find((d) => d.type === "try_clear") || data[1] || null;
        setSlotLeft(defLeft);
        setSlotRight(defRight);
      })
      .catch(() => {
        if (!cancelled) setDegrees([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistSlots = (left: DegreeEntry | null, right: DegreeEntry | null) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ leftId: left?.id ?? null, rightId: right?.id ?? null })
      );
    } catch {
      /* ignore */
    }
  };

  const assignSlot = (side: "left" | "right", deg: DegreeEntry) => {
    if (side === "left") {
      setSlotLeft(deg);
      persistSlots(deg, slotRight);
    } else {
      setSlotRight(deg);
      persistSlots(slotLeft, deg);
    }
  };

  const swapSlots = () => {
    setSlotLeft(slotRight);
    setSlotRight(slotLeft);
    persistSlots(slotRight, slotLeft);
  };

  const counts = useMemo(() => {
    const c = { all: 0, event_point: 0, score_ranking: 0, try_clear: 0, normal: 0 };
    if (!degrees) return c;
    c.all = degrees.length;
    for (const d of degrees) {
      if (d.type in c) c[d.type] += 1;
    }
    return c;
  }, [degrees]);

  const filtered = useMemo(() => {
    if (!degrees) return [];
    const q = query.trim().toLowerCase();
    return degrees.filter((d) => {
      if (typeFilter !== "all" && d.type !== typeFilter) return false;
      if (rankFilter !== "all" && d.rank !== rankFilter) return false;
      if (q) {
        const hay = `${d.id} ${d.name.zh} ${d.name.ja} ${d.name.en} ${d.rank}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [degrees, typeFilter, rankFilter, query]);

  useEffect(() => {
    setVisible(48);
  }, [typeFilter, rankFilter, query, server]);

  const localizeName = (d: DegreeEntry) =>
    locale === "ja" ? d.name.ja || d.name.zh : locale === "en" ? d.name.en || d.name.zh : d.name.zh || d.name.ja;

  const shown = filtered.slice(0, visible);

  return (
    <div className="degrees-section">
      {/* Dual-Degree GBP Profile Preview Bar */}
      <GlassPanel className="degrees-preview-bar mb-6 p-5 sm:p-6">
        <div className="degrees-preview-bar__head">
          <div>
            <h2 className="degrees-preview-bar__title">
              {locale === "en" ? "Dual-Title Profile Preview" : locale === "ja" ? "称号2枠プレビュー" : "手游双称号牌子组合预览"}
            </h2>
            <p className="degrees-preview-bar__hint">
              {locale === "en"
                ? "Pick any two badges below to preview how they pair side-by-side on your BanG Dream! profile."
                : locale === "ja"
                  ? "下の称号カードから左枠・右枠を選んで2枚並びの組み合わせをプレビューできます。"
                  : "点击下方任意牌子的「左牌 / 右牌」，即可还原邦邦手游个人名片的双牌子并排展示效果（自动保存组合）。"}
            </p>
          </div>
          <button type="button" className="stamp-modal__btn" onClick={swapSlots}>
            ⇄ {locale === "en" ? "Swap" : locale === "ja" ? "左右入替" : "左右互换"}
          </button>
        </div>

        <div className="degrees-preview-stage">
          {(
            [
              { label: locale === "en" ? "Main Title (Left)" : "主称号（左牌）", deg: slotLeft },
              { label: locale === "en" ? "Sub Title (Right)" : "副称号（右牌）", deg: slotRight },
            ] as const
          ).map((slot, idx) => {
            const cands = slot.deg ? getDegreeCandidates(slot.deg, server) : [];
            const rLabel = slot.deg ? rankBadgeLabel(slot.deg.rank) : "";
            return (
              <div key={idx} className="degrees-preview-slot">
                <span className="degrees-preview-slot__label">{slot.label}</span>
                {slot.deg ? (
                  <div className="degree-plate degree-plate--lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      key={`${slot.deg.id}-${server}`}
                      src={cands[0] || ""}
                      alt={localizeName(slot.deg)}
                      className="degree-plate__img"
                      onError={(e) => handleDegreeFallback(e, cands)}
                    />
                    {rLabel ? <span className="degree-plate__rank">{rLabel}</span> : null}
                  </div>
                ) : (
                  <div className="degree-plate degree-plate--empty">未选择牌子</div>
                )}
                <p className="degrees-preview-slot__name">
                  {slot.deg ? localizeName(slot.deg) : "—"}
                </p>
              </div>
            );
          })}
        </div>
      </GlassPanel>

      {/* Filters Toolbar */}
      <GlassPanel className="stamps-toolbar mb-6 p-5 sm:p-6">
        <div className="stamps-toolbar__top">
          <div className="comics-type-tabs" role="tablist" aria-label="Degree type">
            {(
              [
                { id: "all", label: "全部牌子", count: counts.all },
                { id: "event_point", label: "活动冲榜牌", count: counts.event_point },
                { id: "score_ranking", label: "分数榜牌", count: counts.score_ranking },
                { id: "try_clear", label: "EX / 试炼达人牌", count: counts.try_clear },
                { id: "normal", label: "乐队 · 角色 · 纪念牌", count: counts.normal },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                className={cn("comics-type-btn", typeFilter === tab.id && "is-active")}
                onClick={() => setTypeFilter(tab.id)}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="stamps-server-toggle" role="tablist" aria-label="Degree server">
            <button
              type="button"
              role="tab"
              aria-selected={server === "cn"}
              className={cn("stamps-server-btn", server === "cn" && "is-active")}
              onClick={() => setServer("cn")}
            >
              国服中文版
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={server === "jp"}
              className={cn("stamps-server-btn", server === "jp" && "is-active")}
              onClick={() => setServer("jp")}
            >
              日服原版
            </button>
          </div>
        </div>

        <div className="stamps-search-wrap mt-3">
          <input
            type="search"
            className="stamps-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索活动名、乐队、角色或称号关键词（如：TOP100、Roselia、EX、全连、周年）..."
          />
        </div>

        <div className="stamps-chip-row mt-3">
          {(
            [
              { id: "all", label: "全部档位" },
              { id: "1", label: "TOP 1 金牌" },
              { id: "10", label: "TOP 10 牌" },
              { id: "100", label: "TOP 100 牌" },
              { id: "1000", label: "TOP 1000 牌" },
              { id: "none", label: "专属 / 纪念牌" },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              className={cn("stamps-char-pill", rankFilter === r.id && "is-active")}
              onClick={() => setRankFilter(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>

        <p className="stamps-count-meta">
          共找到 {filtered.length.toLocaleString()} 块称号牌子 · 当前展示 {shown.length} 块
        </p>
      </GlassPanel>

      {!degrees ? (
        <GlassPanel className="p-12 text-center">
          <div className="cute-loader" aria-hidden><span /><span /><span /></div>
        </GlassPanel>
      ) : shown.length === 0 ? (
        <GlassPanel className="p-12 text-center">
          <p className="text-[var(--text-secondary)]">没有找到符合条件的称号牌子。</p>
        </GlassPanel>
      ) : (
        <>
          <ul className="degrees-grid">
            {shown.map((deg) => {
              const cands = getDegreeCandidates(deg, server);
              const rLabel = rankBadgeLabel(deg.rank);
              const isLeft = slotLeft?.id === deg.id;
              const isRight = slotRight?.id === deg.id;
              return (
                <li key={`${deg.id}-${server}`} className="degree-card">
                  <div className="degree-plate">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cands[0] || ""}
                      alt={localizeName(deg)}
                      loading="lazy"
                      decoding="async"
                      className="degree-plate__img"
                      onError={(e) => handleDegreeFallback(e, cands)}
                    />
                    {rLabel ? <span className="degree-plate__rank">{rLabel}</span> : null}
                  </div>
                  <p className="degree-card__name" title={localizeName(deg)}>
                    {localizeName(deg)}
                  </p>
                  <div className="degree-card__actions">
                    <button
                      type="button"
                      className={cn("degree-slot-btn", isLeft && "is-active")}
                      onClick={() => assignSlot("left", deg)}
                    >
                      {isLeft ? "✓ 左牌" : "设为左牌"}
                    </button>
                    <button
                      type="button"
                      className={cn("degree-slot-btn", isRight && "is-active")}
                      onClick={() => assignSlot("right", deg)}
                    >
                      {isRight ? "✓ 右牌" : "设为右牌"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {visible < filtered.length ? (
            <div className="mt-10 flex justify-center">
              <GlassButton variant="ghost" onClick={() => setVisible((v) => v + 48)}>
                加载更多牌子（剩余 {(filtered.length - visible).toLocaleString()} 块）
              </GlassButton>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
