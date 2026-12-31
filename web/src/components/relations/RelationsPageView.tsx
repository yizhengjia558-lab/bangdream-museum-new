"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { BAND_THEMES, getBandByFolder } from "@/lib/themes";
import { getBandName, getCharacterName } from "@/lib/i18n/display";
import {
  CHARACTER_RELATIONS,
  RELATION_CATEGORY_META,
  type CharacterRelationEdge,
  type RelationCategory,
} from "@/data/character-relations";
import type { CharacterSummary } from "@/lib/data-types";
import { cn } from "@/lib/utils";

export function RelationsPageView({ characters }: { characters: CharacterSummary[] }) {
  const { locale } = useLocale();
  const [category, setCategory] = useState<RelationCategory | "all">("all");
  const [bandSlug, setBandSlug] = useState<string>("all");
  const [selectedCharId, setSelectedCharId] = useState<number | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(CHARACTER_RELATIONS[0]?.id ?? null);

  const charMap = useMemo(() => new Map(characters.map((c) => [c.id, c])), [characters]);

  const filteredEdges = useMemo(() => {
    return CHARACTER_RELATIONS.filter((edge) => {
      if (category !== "all" && edge.category !== category) return false;
      if (bandSlug !== "all") {
        const a = charMap.get(edge.from);
        const b = charMap.get(edge.to);
        const aSlug = a ? getBandByFolder(a.band_folder)?.slug : null;
        const bSlug = b ? getBandByFolder(b.band_folder)?.slug : null;
        if (aSlug !== bandSlug && bSlug !== bandSlug) return false;
      }
      return true;
    });
  }, [category, bandSlug, charMap]);

  // Collect all character IDs participating in filtered edges
  const nodeIds = useMemo(() => {
    const ids = new Set<number>();
    for (const e of filteredEdges) {
      if (charMap.has(e.from)) ids.add(e.from);
      if (charMap.has(e.to)) ids.add(e.to);
    }
    return [...ids].sort((a, b) => a - b);
  }, [filteredEdges, charMap]);

  // Arrange nodes cleanly in an elliptical constellation
  const layout = useMemo(() => {
    const W = 960;
    const H = 620;
    const cx = W / 2;
    const cy = H / 2;
    const rx = 385;
    const ry = 235;
    const pos = new Map<number, { x: number; y: number }>();
    const total = Math.max(1, nodeIds.length);
    nodeIds.forEach((id, i) => {
      const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
      pos.set(id, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
    return { W, H, pos };
  }, [nodeIds]);

  const activeEdge: CharacterRelationEdge | null = useMemo(() => {
    if (selectedEdgeId) {
      const found = filteredEdges.find((e) => e.id === selectedEdgeId);
      if (found) return found;
    }
    return filteredEdges[0] ?? null;
  }, [filteredEdges, selectedEdgeId]);

  const selectedChar = selectedCharId != null ? charMap.get(selectedCharId) ?? null : null;
  const selectedCharEdges = useMemo(() => {
    if (selectedCharId == null) return [];
    return filteredEdges.filter((e) => e.from === selectedCharId || e.to === selectedCharId);
  }, [filteredEdges, selectedCharId]);

  return (
    <div className="museum-page relations-page relative min-h-screen pb-24">
      <BandBackButton color="#6366f1" fallbackHref="/" />

      <section className="page-section relative pt-28 pb-10 sm:pt-32">
        <div className="relative page-container">
          <SectionHeading
            title={locale === "en" ? "Character Relationship Map" : locale === "ja" ? "キャラクター相関図" : "交互式人物关系图（相関図）"}
            subtitle={
              locale === "en"
                ? "Explore cross-band bonds, twin sisters, schoolmates, part-time coworkers, and CRYCHIC ties. Click any line or character to inspect."
                : locale === "ja"
                  ? "バンドを超えた絆・姉妹・同じ学校・バイト仲間・CRYCHIC の関係を可視化。線やキャラをタップして詳細を表示。"
                  : "探索跨乐队羁绊、姐妹幼驯染、同校学园（羽丘/花咲川/月之森）、打工搭档与 CRYCHIC 纠葛。点击连线看关系详情，点击头像直达角色展厅。"
            }
          />

          {/* Filter controls */}
          <div className="events-filter-bar mt-6">
            <div className="events-filter-bar__bands" role="group" aria-label="Relation category">
              <button
                type="button"
                className={cn("events-band-pill", category === "all" && "is-active")}
                style={{ "--pill-accent": "#6366f1" } as React.CSSProperties}
                onClick={() => setCategory("all")}
              >
                {locale === "en" ? "All Bonds" : locale === "ja" ? "すべて" : "全部关系"} ({CHARACTER_RELATIONS.length})
              </button>
              {(Object.keys(RELATION_CATEGORY_META) as RelationCategory[]).map((cat) => {
                const meta = RELATION_CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    className={cn("events-band-pill", category === cat && "is-active")}
                    style={{ "--pill-accent": meta.color } as React.CSSProperties}
                    onClick={() => setCategory(category === cat ? "all" : cat)}
                  >
                    <span className="events-band-pill__dot" />
                    <span>{meta.label[locale]}</span>
                  </button>
                );
              })}
            </div>

            <div className="events-filter-bar__bands" role="group" aria-label="Band filter">
              <button
                type="button"
                className={cn("events-band-pill", bandSlug === "all" && "is-active")}
                onClick={() => setBandSlug("all")}
              >
                {locale === "en" ? "All Bands" : locale === "ja" ? "全バンド" : "全部乐队"}
              </button>
              {BAND_THEMES.map((b) => (
                <button
                  key={b.slug}
                  type="button"
                  className={cn("events-band-pill", bandSlug === b.slug && "is-active")}
                  style={{ "--pill-accent": b.colors.primary } as React.CSSProperties}
                  onClick={() => setBandSlug(bandSlug === b.slug ? "all" : b.slug)}
                >
                  <span className="events-band-pill__dot" />
                  <span>{getBandName(b, locale)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
            {/* Interactive SVG Constellation */}
            <div className="relations-canvas-shell p-3 sm:p-4">
              <svg
                viewBox={`0 0 ${layout.W} ${layout.H}`}
                className="relations-svg"
                role="img"
                aria-label="BanG Dream character relationship graph"
              >
                {/* Edges */}
                {filteredEdges.map((edge) => {
                  const p1 = layout.pos.get(edge.from);
                  const p2 = layout.pos.get(edge.to);
                  if (!p1 || !p2) return null;
                  const isSelected = activeEdge?.id === edge.id;
                  const isCharHighlighted =
                    selectedCharId != null && (edge.from === selectedCharId || edge.to === selectedCharId);
                  const dimmed =
                    selectedCharId != null && !isCharHighlighted && !isSelected;
                  const color = RELATION_CATEGORY_META[edge.category].color;
                  const mx = (p1.x + p2.x) / 2;
                  const my = (p1.y + p2.y) / 2;
                  // Slight curve toward center for clarity
                  const cx = mx * 0.88 + (layout.W / 2) * 0.12;
                  const cy = my * 0.88 + (layout.H / 2) * 0.12;

                  return (
                    <g
                      key={edge.id}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedEdgeId(edge.id);
                        setSelectedCharId(null);
                      }}
                    >
                      <path
                        d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                      />
                      <path
                        d={`M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={isSelected ? 4 : isCharHighlighted ? 3 : 2}
                        strokeOpacity={dimmed ? 0.15 : isSelected ? 1 : 0.72}
                        strokeDasharray={edge.category === "school" ? "6 4" : undefined}
                      />
                    </g>
                  );
                })}

                {/* Character Nodes */}
                {nodeIds.map((id) => {
                  const c = charMap.get(id);
                  const p = layout.pos.get(id);
                  if (!c || !p) return null;
                  const band = getBandByFolder(c.band_folder);
                  const color = band?.colors.primary || "#ff5a7a";
                  const isFocused =
                    selectedCharId === id ||
                    activeEdge?.from === id ||
                    activeEdge?.to === id;
                  const name = getCharacterName(c, locale);
                  const shortName = name.length > 5 ? name.slice(-2) : name;

                  return (
                    <g
                      key={id}
                      transform={`translate(${p.x}, ${p.y})`}
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedCharId(selectedCharId === id ? null : id);
                        const firstEdge = filteredEdges.find((e) => e.from === id || e.to === id);
                        if (firstEdge) setSelectedEdgeId(firstEdge.id);
                      }}
                    >
                      <circle
                        r={isFocused ? 24 : 19}
                        fill={color}
                        fillOpacity={isFocused ? 1 : 0.88}
                        stroke="#ffffff"
                        strokeWidth={isFocused ? 3.5 : 2}
                      />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fill="#ffffff"
                        fontSize={isFocused ? 11.5 : 10.5}
                        fontWeight={800}
                      >
                        {shortName}
                      </text>
                      <text
                        textAnchor="middle"
                        y={isFocused ? 37 : 32}
                        fill="var(--text-primary)"
                        fontSize={10.5}
                        fontWeight={700}
                      >
                        {name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Right Inspector Panel */}
            <div className="flex flex-col gap-4">
              {activeEdge && (
                <div className="museum-card-panel flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-extrabold text-white"
                      style={{ background: RELATION_CATEGORY_META[activeEdge.category].color }}
                    >
                      {RELATION_CATEGORY_META[activeEdge.category].label[locale]}
                    </span>
                    <span className="text-xs font-bold text-[var(--text-muted)]">
                      {activeEdge.label[locale]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--museum-bg)] p-3">
                    {[activeEdge.from, activeEdge.to].map((cid) => {
                      const c = charMap.get(cid);
                      if (!c) return null;
                      const b = getBandByFolder(c.band_folder);
                      return (
                        <Link
                          key={cid}
                          href={`/characters/${cid}/`}
                          className="flex flex-1 flex-col items-center gap-1 rounded-xl p-2 text-center transition hover:bg-[var(--glass-hover)]"
                        >
                          <span
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold text-white shadow"
                            style={{ background: b?.colors.primary || "#ff5a7a" }}
                          >
                            {getCharacterName(c, locale).slice(-2)}
                          </span>
                          <span className="text-xs font-extrabold text-[var(--text-primary)]">
                            {getCharacterName(c, locale)}
                          </span>
                          {b && (
                            <span className="text-[10.5px] font-semibold text-[var(--text-muted)]">
                              {getBandName(b, locale)}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {activeEdge.note[locale]}
                  </p>
                </div>
              )}

              {selectedChar && (
                <div className="museum-card-panel flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                      {getCharacterName(selectedChar, locale)} · {selectedCharEdges.length}{" "}
                      {locale === "en" ? "connections" : "条关联"}
                    </h3>
                    <Link href={`/characters/${selectedChar.id}/`} className="museum-pill-btn museum-pill-btn--primary !py-1 !text-xs">
                      {locale === "en" ? "Open Profile →" : "进入角色展厅 →"}
                    </Link>
                  </div>
                  <div className="flex flex-col gap-2">
                    {selectedCharEdges.map((edge) => {
                      const otherId = edge.from === selectedChar.id ? edge.to : edge.from;
                      const other = charMap.get(otherId);
                      if (!other) return null;
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedEdgeId(edge.id)}
                          className={cn(
                            "flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition",
                            activeEdge?.id === edge.id
                              ? "border-[var(--brand-pink)] bg-[var(--brand-pink)]/10 text-[var(--text-primary)]"
                              : "border-[var(--glass-border)] bg-[var(--museum-bg)] text-[var(--text-secondary)]"
                          )}
                        >
                          <span>↔ {getCharacterName(other, locale)}</span>
                          <span className="font-bold text-[var(--brand-pink-ink)]">{edge.label[locale]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick List of All Filtered Relations */}
              <div className="museum-card-panel flex max-h-[340px] flex-col gap-2 overflow-y-auto">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {locale === "en" ? "All Matching Bonds" : "关系索引列表"} ({filteredEdges.length})
                </h3>
                {filteredEdges.map((edge) => {
                  const a = charMap.get(edge.from);
                  const b = charMap.get(edge.to);
                  if (!a || !b) return null;
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => {
                        setSelectedEdgeId(edge.id);
                        setSelectedCharId(null);
                      }}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition",
                        activeEdge?.id === edge.id
                          ? "border-[var(--brand-pink)] bg-[var(--brand-pink)]/10 font-bold text-[var(--text-primary)]"
                          : "border-[var(--glass-border)] bg-[var(--museum-bg)] text-[var(--text-secondary)] hover:border-[var(--brand-pink)]/50"
                      )}
                    >
                      <span>
                        {getCharacterName(a, locale)} ↔ {getCharacterName(b, locale)}
                      </span>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                        style={{ background: RELATION_CATEGORY_META[edge.category].color }}
                      >
                        {edge.label[locale]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
