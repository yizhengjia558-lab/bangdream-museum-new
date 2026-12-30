"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BandBackButton } from "@/components/bands/BandBackButton";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { fetchCardsCatalog, fetchSongsCatalog, getCharacterSummaries } from "@/lib/data";
import { getCardAttrColor, getCardStarCount } from "@/lib/card-attrs";
import { getBandName, getCardName, getCharacterName } from "@/lib/i18n/display";
import { cardImageUrl } from "@/lib/card-image";
import { getCharacterSdCandidates } from "@/lib/bestdori-assets";
import { maybeProxyBestdoriUrl } from "@/lib/live2d-proxy";
import { extractStageChibiPose } from "@/lib/sd-sheet";
import { getSongTitle } from "@/lib/songs";
import { BAND_THEMES, getBandByFolder } from "@/lib/themes";
import type { CardData, SongData } from "@/lib/data-types";
import { assetUrl, cn } from "@/lib/utils";

const STORAGE_KEY = "bd-formations-v1";
const DECK_COUNT = 40;
const DECKS_PER_PAGE = 5;
const DECK_PAGE_COUNT = Math.ceil(DECK_COUNT / DECKS_PER_PAGE);

type RecommendPriority = "total" | "bonus" | "perf" | "tech" | "vis";
type RecommendMinStar = "all" | "5" | "4" | "3";

interface RecommendOptions {
  attr: "all" | "powerful" | "cool" | "pure" | "happy";
  band: string;
  priority: RecommendPriority;
  minStar: RecommendMinStar;
  trainedOnly: boolean;
  preferSpecial: boolean;
}

const DEFAULT_RECOMMEND_OPTIONS: RecommendOptions = {
  attr: "all",
  band: "all",
  priority: "total",
  minStar: "all",
  trainedOnly: false,
  preferSpecial: false,
};

const RECOMMEND_ATTRS: Array<{
  id: RecommendOptions["attr"];
  label: string;
  color: string;
}> = [
  { id: "all", label: "不指定", color: "var(--brand-pink)" },
  { id: "powerful", label: "Powerful", color: "#ff3b5c" },
  { id: "cool", label: "Cool", color: "#3b8bff" },
  { id: "pure", label: "Pure", color: "#34c759" },
  { id: "happy", label: "Happy", color: "#ff9f1a" },
];

const RECOMMEND_PRIORITIES: Array<{
  id: RecommendPriority;
  label: string;
}> = [
  { id: "total", label: "综合能力优先" },
  { id: "bonus", label: "活动加成优先" },
  { id: "perf", label: "演出优先" },
  { id: "tech", label: "技巧优先" },
  { id: "vis", label: "形象优先" },
];

function scoreCardForRecommend(card: CardData, opts: RecommendOptions): number {
  const st = calcCardStats(card);
  let base =
    opts.priority === "perf"
      ? st.perf * 3 + st.tech + st.vis
      : opts.priority === "tech"
        ? st.tech * 3 + st.perf + st.vis
        : opts.priority === "vis"
          ? st.vis * 3 + st.perf + st.tech
          : st.perf + st.tech + st.vis;

  if (opts.minStar !== "all") {
    const min = Number(opts.minStar);
    if (getCardStarCount(card) >= min) base += 12000;
  }
  if (opts.trainedOnly && (card.trained_file || card.trained_image)) {
    base += 8000;
  }
  if (
    opts.preferSpecial &&
    (card.card_kind === "kirafes" ||
      card.card_kind === "limited" ||
      card.card_kind === "birthday" ||
      card.card_kind === "collab")
  ) {
    base += 9000;
  }
  return base;
}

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
    name: i === 0 ? "Poppin'Party" : `乐队 ${i + 1}`,
    cardIds: [null, null, null, null, null],
    favoriteSong: "Tokimeki Experience!",
    tagline: "キラキラドキドキ！我的专属邦邦梦幻乐队",
  }));
}

function normalizeAttr(attr?: string | null): string {
  const key = (attr || "").toLowerCase().trim();
  if (key === "power" || key === "powerful") return "powerful";
  if (key === "cool") return "cool";
  if (key === "pure") return "pure";
  if (key === "happy") return "happy";
  return key;
}

function getCardArt(card: CardData): string {
  return card.trained_file || card.trained_image || card.untrained_file || card.untrained_image || "";
}

function getCardThumbCandidates(card: CardData): string[] {
  const urls: string[] = [];
  const numId = Number(card.id);
  const resName = card.sd_resource_name?.replace(/^sd/i, "res");
  const isTrained = Boolean(card.trained_file || card.trained_image);
  const suffix = isTrained ? "after_training" : "normal";

  if (Number.isFinite(numId) && numId > 0 && resName) {
    const group = String(Math.floor(numId / 50)).padStart(5, "0");
    urls.push(maybeProxyBestdoriUrl(`https://bestdori.com/assets/jp/thumb/chara/card${group}_rip/${resName}_${suffix}.png`));
    if (numId % 50 === 0 && numId >= 50) {
      const prevGroup = String(Math.floor((numId - 1) / 50)).padStart(5, "0");
      urls.push(maybeProxyBestdoriUrl(`https://bestdori.com/assets/jp/thumb/chara/card${prevGroup}_rip/${resName}_${suffix}.png`));
    }
    urls.push(maybeProxyBestdoriUrl(`https://bestdori.com/assets/cn/thumb/chara/card${group}_rip/${resName}_${suffix}.png`));
  }
  const fallback = getCardArt(card);
  if (fallback) urls.push(cardImageUrl(fallback, "thumb"));
  return [...new Set(urls)];
}

function GbpCardThumb({ card, alt }: { card: CardData; alt: string }) {
  const candidates = useMemo(() => getCardThumbCandidates(card), [card]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setIdx(0));
    return () => window.cancelAnimationFrame(raf);
  }, [card.id]);

  const src = candidates[idx];
  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="gbp-card-thumb-img"
      onError={() => {
        if (idx + 1 < candidates.length) setIdx((n) => n + 1);
      }}
    />
  );
}

function calcCardStats(card: CardData | null) {
  if (!card) return { perf: 0, tech: 0, vis: 0 };
  const stars = getCardStarCount(card) || 2;
  const base = stars >= 5 ? 14200 : stars === 4 ? 12400 : stars === 3 ? 9600 : 6400;
  let hash = 0;
  for (let i = 0; i < card.id.length; i++) hash = (hash * 31 + card.id.charCodeAt(i)) % 997;
  return {
    perf: base + (hash % 420),
    tech: base + ((hash * 7) % 410),
    vis: base + ((hash * 13) % 430),
  };
}

function AttrGlyph({ attr }: { attr?: string | null }) {
  const key = (attr || "").toLowerCase();
  if (key === "power" || key === "powerful") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M8.6 1.6c.4 2.1-.6 3.5-1.5 4.6-.7.8-1.2 1.5-1.2 2.4 0 1 .8 1.8 1.9 1.8 1.3 0 2.3-1.1 2.3-2.6 0-.6-.2-1.2-.5-1.8 1.9.9 3.2 2.7 3.2 4.9 0 2.6-2.1 4.5-4.8 4.5S3.2 13.5 3.2 10.9c0-2.5 1.7-4.5 3.4-6.3.9-.9 1.6-1.9 2-3Z" />
      </svg>
    );
  }
  if (key === "cool") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M10.8 2.1A5.9 5.9 0 1 0 13.9 11a4.7 4.7 0 0 1-5.8-6.4c.5-1.1 1.5-2 2.7-2.5Z" />
      </svg>
    );
  }
  if (key === "pure") {
    return (
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
        <path d="M8 7.4C6.9 5.2 7.2 2.4 8 2.4s1.1 2.8 0 5Zm0 1.2c1.1 2.2.8 5 0 5s-1.1-2.8 0-5ZM7.4 8c-2.2 1.1-5 .8-5 0s2.8-1.1 5 0Zm1.2 0c2.2-1.1 5-.8 5 0s-2.8 1.1-5 0Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <circle cx="5.8" cy="6.2" r="1.2" />
      <circle cx="10.2" cy="6.2" r="1.2" />
      <path d="M4.6 9.3c.7 1.8 2 2.6 3.4 2.6s2.7-.8 3.4-2.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function GbpStarDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }} aria-hidden>
      <defs>
        <linearGradient id="gbp-star-rainbow-grad" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#ff6bb8" />
          <stop offset="28%" stopColor="#ffe770" />
          <stop offset="56%" stopColor="#6cf5d0" />
          <stop offset="82%" stopColor="#73bfff" />
          <stop offset="100%" stopColor="#c58aff" />
        </linearGradient>
        <linearGradient id="gbp-star-gold-grad" x1="18%" y1="6%" x2="82%" y2="94%">
          <stop offset="0%" stopColor="#fff8be" />
          <stop offset="48%" stopColor="#ffd338" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function GbpStarStack({ count, trained }: { count: number; trained: boolean }) {
  if (count <= 0) return null;
  const fill = trained ? "url(#gbp-star-rainbow-grad)" : "url(#gbp-star-gold-grad)";
  const innerStroke = trained ? "#d9468f" : "#c97400";
  return (
    <span
      className={cn("gbp-card-slot__stars", trained && "gbp-card-slot__stars--rainbow")}
      aria-hidden
    >
      {Array.from({ length: count }, (_, sIdx) => (
        <svg key={sIdx} viewBox="0 0 24 24" className="gbp-star-svg">
          <path
            d="M12 2.1l2.85 5.95 6.52.88-4.76 4.55 1.18 6.48L12 16.82l-5.79 3.14 1.18-6.48-4.76-4.55 6.52-.88L12 2.1z"
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M12 2.1l2.85 5.95 6.52.88-4.76 4.55 1.18 6.48L12 16.82l-5.79 3.14 1.18-6.48-4.76-4.55 6.52-.88L12 2.1z"
            fill={fill}
            stroke={innerStroke}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <path
            d="M12 4.6l1.45 3.3 3.45.45-2.55 2.35-.75-2.65L12 4.6z"
            fill="rgba(255, 255, 255, 0.65)"
          />
        </svg>
      ))}
    </span>
  );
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

const chibiCache = new Map<string, string>();

function StageChibiStand({
  characterId,
  sdResourceName,
  alt,
}: {
  characterId: number;
  sdResourceName?: string | null;
  alt: string;
}) {
  const cacheKey = `${characterId}:${sdResourceName || "default"}:stage-bl`;
  const [dataUrl, setDataUrl] = useState<string | null>(() => chibiCache.get(cacheKey) ?? null);

  useEffect(() => {
    const cached = chibiCache.get(cacheKey);
    if (cached) {
      const raf = window.requestAnimationFrame(() => setDataUrl(cached));
      return () => window.cancelAnimationFrame(raf);
    }

    let cancelled = false;
    const clearRaf = window.requestAnimationFrame(() => {
      if (!cancelled) setDataUrl(null);
    });
    const candidates = getCharacterSdCandidates(characterId, sdResourceName);

    void (async () => {
      for (const url of candidates) {
        try {
          const pose = await extractStageChibiPose(url, "bl", 360);
          const hit = pose.dataUrl;
          if (hit) {
            chibiCache.set(cacheKey, hit);
            if (!cancelled) setDataUrl(hit);
            return;
          }
        } catch {
          // try next candidate
        }
      }
      if (!cancelled) setDataUrl(null);
    })();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(clearRaf);
    };
  }, [cacheKey, characterId, sdResourceName]);

  if (!dataUrl) {
    return (
      <span className="gbp-form-stage__empty" aria-hidden>
        ★
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={alt}
      className="gbp-form-stage__chibi-img"
      draggable={false}
    />
  );
}

export function FormationPageView({ embedded = false }: { embedded?: boolean } = {}) {
  const { locale, t } = useLocale();
  const [catalog, setCatalog] = useState<CardData[] | null>(null);
  const [songs, setSongs] = useState<SongData[]>([]);
  const [activeDeckIdx, setActiveDeckIdx] = useState(0);
  const [mainDeckIdx, setMainDeckIdx] = useState(0);
  const [decks, setDecks] = useState<BandDeck[]>(makeDefaultDecks);
  const [pickerSlot, setPickerSlot] = useState<number | null>(null);
  const [recommendOpen, setRecommendOpen] = useState(false);
  const [recommendOpts, setRecommendOpts] = useState<RecommendOptions>(DEFAULT_RECOMMEND_OPTIONS);
  const [exportOpen, setExportOpen] = useState(false);
  const [filterBand, setFilterBand] = useState<string>("all");
  const [filterChar, setFilterChar] = useState<string>("all");
  const [filterAttr, setFilterAttr] = useState<string>("all");
  const [filterStar, setFilterStar] = useState<string>("all");
  const [searchText, setSearchText] = useState("");
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [hasStoredData, setHasStoredData] = useState(false);
  const seededDefaultRef = useRef(false);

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

  useEffect(() => {
    let loadedValid = false;
    let nextDecks: BandDeck[] | null = null;
    let nextMain: number | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredFormations>;
        if (Array.isArray(parsed.decks) && parsed.decks.length > 0) {
          const fallbackDecks = makeDefaultDecks();
          nextDecks = fallbackDecks.map((fb, idx) => {
            const d = parsed.decks?.[idx];
            if (!d) return fb;
            const rawIds = Array.isArray(d?.cardIds) ? d.cardIds : fb.cardIds;
            const cardIds = Array.from({ length: 5 }, (_, slot) =>
              typeof rawIds[slot] === "string" && rawIds[slot] ? rawIds[slot] : null
            );
            return {
              name: typeof d?.name === "string" ? d.name : fb.name,
              cardIds,
              favoriteSong: typeof d?.favoriteSong === "string" ? d.favoriteSong : fb.favoriteSong,
              tagline: typeof d?.tagline === "string" ? d.tagline : fb.tagline,
            };
          });
          if (
            typeof parsed.mainDeck === "number" &&
            Number.isInteger(parsed.mainDeck) &&
            parsed.mainDeck >= 0 &&
            parsed.mainDeck < DECK_COUNT
          ) {
            nextMain = parsed.mainDeck;
          }
          loadedValid = true;
        }
      }
    } catch {
      /* ignore */
    }

    const raf = window.requestAnimationFrame(() => {
      if (nextDecks) setDecks(nextDecks);
      if (nextMain !== null) setMainDeckIdx(nextMain);
      setHasStoredData(loadedValid);
      setStorageReady(true);
    });
    return () => window.cancelAnimationFrame(raf);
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

  useEffect(() => {
    if (!storageReady || hasStoredData || seededDefaultRef.current) return;
    if (!catalog || !catalog.length) return;
    seededDefaultRef.current = true;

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
          if (prev.some((d) => d.cardIds.some(Boolean))) return prev;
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
  }, [allMembers, catalog, storageReady, hasStoredData]);

  useEffect(() => {
    if (pickerSlot === null && !recommendOpen) return;
    document.body.classList.add("card-detail-open");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (recommendOpen) setRecommendOpen(false);
        else setPickerSlot(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("card-detail-open");
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerSlot, recommendOpen]);

  const activeDeck = decks[activeDeckIdx] ?? decks[0];
  const slotCards = useMemo(
    () => activeDeck.cardIds.map((id) => (id ? cardById.get(id) ?? null : null)),
    [activeDeck.cardIds, cardById]
  );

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
        const a = normalizeAttr(c.attribute);
        attrCounts.set(a, (attrCounts.get(a) ?? 0) + 1);
      }
    }

    const dominantBand = [...bandCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const dominantAttr = [...attrCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

    const slotBonuses = slotCards.map((c) => {
      if (!c) return 0;
      let bonus = 0;
      if (dominantBand && c.band_folder === dominantBand) bonus += 10;
      if (dominantAttr && normalizeAttr(c.attribute) === dominantAttr) bonus += 5;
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

  const applyRecommendedBand = (opts: RecommendOptions) => {
    if (!catalog?.length) return;

    const minStarNum = opts.minStar === "all" ? 0 : Number(opts.minStar);
    const matchesHardFilters = (c: CardData, strictAttr: boolean, strictStar: boolean, strictTrained: boolean) => {
      if (!getCardArt(c)) return false;
      if (opts.band !== "all" && c.band_folder !== opts.band) return false;
      if (strictAttr && opts.attr !== "all" && normalizeAttr(c.attribute) !== opts.attr) return false;
      if (strictStar && minStarNum > 0 && getCardStarCount(c) < minStarNum) return false;
      if (strictTrained && opts.trainedOnly && !(c.trained_file || c.trained_image)) return false;
      return true;
    };

    const pickBestCardForMember = (memberId: number, targetAttr: string | null) => {
      const tiers = [
        catalog.filter(
          (c) =>
            c.character_id === memberId &&
            matchesHardFilters(c, true, true, true) &&
            (!targetAttr || normalizeAttr(c.attribute) === targetAttr)
        ),
        catalog.filter((c) => c.character_id === memberId && matchesHardFilters(c, true, false, true)),
        catalog.filter((c) => c.character_id === memberId && matchesHardFilters(c, true, false, false)),
        catalog.filter((c) => c.character_id === memberId && matchesHardFilters(c, false, false, false)),
      ];
      const list = tiers.find((t) => t.length > 0) ?? [];
      if (!list.length) return null;
      return [...list].sort((a, b) => scoreCardForRecommend(b, opts) - scoreCardForRecommend(a, opts))[0];
    };

    // Determine target band & attribute for bonus-priority mode when unspecified.
    let targetBand = opts.band !== "all" ? opts.band : null;
    const fixedAttr: "powerful" | "cool" | "pure" | "happy" | null = opts.attr !== "all" ? opts.attr : null;
    let targetAttr: "powerful" | "cool" | "pure" | "happy" | null = fixedAttr;

    if (opts.priority === "bonus" && !targetBand) {
      let bestBandScore = -1;
      const allAttrs = ["powerful", "cool", "pure", "happy"] as const;
      const attrCandidates = fixedAttr ? ([fixedAttr] as const) : allAttrs;
      for (const b of BAND_THEMES) {
        const bMembers = allMembers.filter((m) => m.band_folder === b.folder).slice(0, 5);
        for (const a of attrCandidates) {
          let sum = 0;
          for (const m of bMembers) {
            const c = pickBestCardForMember(m.id, a);
            if (c) sum += scoreCardForRecommend(c, { ...opts, attr: a });
          }
          if (sum > bestBandScore) {
            bestBandScore = sum;
            targetBand = b.folder;
            targetAttr = a;
          }
        }
      }
    }

    let orderedIds: Array<string | null> = [null, null, null, null, null];
    let nextName = activeDeck.name;

    if (targetBand) {
      const bandTheme = BAND_THEMES.find((b) => b.folder === targetBand);
      const members = allMembers.filter((m) => m.band_folder === targetBand).slice(0, 5);
      const picked = members.map((m) => pickBestCardForMember(m.id, targetAttr)?.id ?? null);
      // Place vocalist / 1st member in center leader slot (index 2).
      orderedIds = [
        picked[1] ?? null,
        picked[2] ?? null,
        picked[0] ?? null,
        picked[3] ?? null,
        picked[4] ?? null,
      ];
      if (bandTheme) nextName = getBandName(bandTheme, locale);
    } else {
      // Cross-band optimal: pick top 5 distinct characters matching criteria.
      const bestPerMember = allMembers
        .map((m) => pickBestCardForMember(m.id, targetAttr))
        .filter((c): c is CardData => Boolean(c))
        .sort((a, b) => scoreCardForRecommend(b, opts) - scoreCardForRecommend(a, opts))
        .slice(0, 5);

      const ids = bestPerMember.map((c) => c.id);
      orderedIds = [
        ids[1] ?? null,
        ids[2] ?? null,
        ids[0] ?? null,
        ids[3] ?? null,
        ids[4] ?? null,
      ];
      const attrLabel = RECOMMEND_ATTRS.find((a) => a.id === opts.attr)?.label;
      nextName =
        opts.attr !== "all" && attrLabel
          ? `${attrLabel} 最优队`
          : locale === "en"
            ? "Recommended Band"
            : locale === "ja"
              ? "おすすめ編成"
              : "推荐最优队";
    }

    updateActiveDeck({ name: nextName, cardIds: orderedIds });
    setRecommendOpen(false);
    const priLabel = RECOMMEND_PRIORITIES.find((p) => p.id === opts.priority)?.label ?? "综合能力优先";
    const attrTag = opts.attr === "all" ? "全属性" : RECOMMEND_ATTRS.find((a) => a.id === opts.attr)?.label ?? "";
    setToast(`已完成推荐编组：${attrTag} · ${priLabel}`);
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
      name: locale === "en" ? "Dream Band" : locale === "ja" ? "ドリーム編成" : "跨团梦幻队",
      cardIds: chosen,
    });
  };

  const clearDeck = () => {
    updateActiveDeck({ cardIds: [null, null, null, null, null] });
  };

  const pickerCardsAll = useMemo(() => {
    if (!catalog || pickerSlot === null) return [];
    const q = searchText.trim().toLowerCase();
    return catalog
      .filter((c) => {
        if (!getCardArt(c)) return false;
        if (filterBand !== "all" && c.band_folder !== filterBand) return false;
        if (filterChar !== "all" && String(c.character_id) !== filterChar) return false;
        if (filterAttr !== "all" && normalizeAttr(c.attribute) !== filterAttr) return false;
        if (filterStar !== "all" && String(getCardStarCount(c)) !== filterStar) return false;
        if (q) {
          const hay = [c.card_name, c.card_name_jp, c.character_name_cn, c.character_name_jp, c.band]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => getCardStarCount(b) - getCardStarCount(a));
  }, [catalog, pickerSlot, filterBand, filterChar, filterAttr, filterStar, searchText]);

  const pickerCards = useMemo(() => pickerCardsAll.slice(0, 120), [pickerCardsAll]);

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

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#d46472");
      bg.addColorStop(0.55, "#b95462");
      bg.addColorStop(1, "#a66c55");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      drawRoundedRect(ctx, 44, 48, W - 88, H - 96, 30);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      drawRoundedRect(ctx, 76, 76, 360, 50, 25);
      ctx.fillStyle = "#ff3b72";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(`★ ${activeDeck.name || "BanG Dream!"}`, 102, 109);

      ctx.fillStyle = "#ff3b72";
      ctx.font = "bold 26px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`综合能力  ${summary.total.toLocaleString()}`, W - 84, 108);
      ctx.fillStyle = "#5c5363";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText(`活动加成 +${summary.totalBonus}%`, W - 84, 134);
      ctx.textAlign = "left";

      const cardW = 212;
      const cardH = 212;
      const gap = 22;
      const startX = (W - (cardW * 5 + gap * 4)) / 2;
      const cardY = 176;

      for (let i = 0; i < 5; i++) {
        const card = slotCards[i];
        const x = startX + i * (cardW + gap);
        ctx.save();
        drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
        ctx.fillStyle = "#fff0f5";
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

        drawRoundedRect(ctx, x, cardY, cardW, cardH, 16);
        ctx.lineWidth = i === 2 ? 6 : 4;
        ctx.strokeStyle = i === 2 ? "#ff3b72" : "#f0a6be";
        ctx.stroke();

        if (i === 2) {
          drawRoundedRect(ctx, x + 56, cardY - 16, 100, 30, 15);
          ctx.fillStyle = "#ff3b72";
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 15px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("队长", x + 106, cardY + 4);
          ctx.textAlign = "left";
        }

        const label = card
          ? card.character_name_cn || card.character_name_jp || card.card_name
          : "空位";
        ctx.fillStyle = "#2b2233";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label.slice(0, 10), x + cardW / 2, cardY + cardH + 34);
        ctx.fillStyle = "#ff3b72";
        ctx.font = "bold 16px sans-serif";
        ctx.fillText(`+${summary.slotBonuses[i]}%`, x + cardW / 2, cardY + cardH + 60);
        ctx.textAlign = "left";
      }

      drawRoundedRect(ctx, 76, 520, W - 152, 134, 22);
      ctx.fillStyle = "#fff4f8";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#f7bfd2";
      ctx.stroke();

      ctx.fillStyle = "#2b2233";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(`♪ 代表曲：${activeDeck.favoriteSong || "Tokimeki Experience!"}`, 106, 574);
      ctx.fillStyle = "#665965";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(activeDeck.tagline || "BanG Dream! Digital Character Museum", 106, 616);

      ctx.fillStyle = "#ff3b72";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("BanG Dream! 数字角色博物馆 · 乐队编成名片", W - 106, 616);

      const link = document.createElement("a");
      link.download = `bangdream-formation-${activeDeckIdx + 1}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setToast("高清应援名片 PNG 已保存！");
    } catch {
      setToast("导出失败，请稍后重试");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="museum-page gbp-form-page">
      <GbpStarDefs />
      {/* Warm Coral-Red CiRCLE Live House Backdrop with diagonal watermark & stars */}
      <div className="gbp-form-bg" aria-hidden>
        <span className="gbp-form-bg__watermark">BanG Dream!</span>
        <span className="gbp-form-bg__floor" />
      </div>

      <section className={cn("page-section relative z-10", embedded ? "pt-2 pb-14" : "pt-20 pb-14 sm:pt-24 sm:pb-16")}>
        <div className="gbp-form-shell">
          {/* Game Top Left Title Ribbon */}
          <div className="gbp-form-header">
            {!embedded ? <BandBackButton color="#ff3b72" fallbackHref="/" /> : null}
            <div className="gbp-form-title-pill">
              <span className="gbp-form-title-pill__sub">
                {locale === "en" ? "BAND" : locale === "ja" ? "バンド" : "乐队"}
              </span>
              <h1 className="gbp-form-title-pill__main">
                {locale === "en" ? "Band Formation" : locale === "ja" ? "バンド編成" : "乐队编成"}
              </h1>
            </div>
          </div>

          {/* Folder-Tab Top Row: Protruding White Name Tab + Coral Deck Switcher */}
          <div className="gbp-form-folder-row">
            <div className="gbp-form-name-tab">
              <div className="gbp-form-name-box">
                <input
                  type="text"
                  value={activeDeck.name}
                  maxLength={20}
                  onChange={(e) => updateActiveDeck({ name: e.target.value })}
                  aria-label="Band name"
                  className="gbp-form-name-input"
                />
                <span className="gbp-form-name-pencil" aria-hidden>
                  ✎
                </span>
              </div>
              <button
                type="button"
                className={cn("gbp-form-main-pill", mainDeckIdx === activeDeckIdx && "is-active")}
                onClick={() => {
                  setMainDeckIdx(activeDeckIdx);
                  persist(decks, activeDeckIdx);
                }}
              >
                <span className="gbp-form-main-pill__star" aria-hidden>
                  ★
                </span>
                <span>{mainDeckIdx === activeDeckIdx ? "主乐队设定" : "设为主乐队"}</span>
              </button>
            </div>

            <div className="gbp-form-deck-bar" role="tablist" aria-label="Band decks">
              {(() => {
                const deckPage = Math.floor(activeDeckIdx / DECKS_PER_PAGE);
                const pageStart = deckPage * DECKS_PER_PAGE;
                const pageIndices = Array.from(
                  { length: Math.min(DECKS_PER_PAGE, DECK_COUNT - pageStart) },
                  (_, offset) => pageStart + offset
                );
                const jumpToPage = (nextPage: number) => {
                  const wrapped = (nextPage + DECK_PAGE_COUNT) % DECK_PAGE_COUNT;
                  const offsetInPage = activeDeckIdx % DECKS_PER_PAGE;
                  setActiveDeckIdx(Math.min(DECK_COUNT - 1, wrapped * DECKS_PER_PAGE + offsetInPage));
                };
                return (
                  <>
                    <button
                      type="button"
                      className="gbp-form-deck-arrow"
                      aria-label="Previous deck page"
                      title="上一组乐队"
                      onClick={() => jumpToPage(deckPage - 1)}
                    >
                      «
                    </button>
                    {pageIndices.map((i) => {
                      const hasCards = decks[i]?.cardIds.some(Boolean);
                      const isMain = mainDeckIdx === i;
                      return (
                        <button
                          key={i}
                          type="button"
                          role="tab"
                          aria-selected={activeDeckIdx === i}
                          className={cn(
                            "gbp-form-deck-pill",
                            activeDeckIdx === i && "is-active",
                            hasCards && "has-cards"
                          )}
                          onClick={() => setActiveDeckIdx(i)}
                        >
                          {isMain ? <span className="gbp-form-deck-pill__star" aria-hidden>★</span> : null}
                          <span>
                            {locale === "en" ? `Band ${i + 1}` : locale === "ja" ? `バンド${i + 1}` : `乐队 ${i + 1}`}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="gbp-form-deck-arrow"
                      aria-label="Next deck page"
                      title="下一组乐队"
                      onClick={() => jumpToPage(deckPage + 1)}
                    >
                      »
                    </button>
                    <select
                      aria-label="Jump to deck group"
                      className="gbp-form-deck-page-select"
                      value={deckPage}
                      onChange={(e) => jumpToPage(Number(e.target.value))}
                    >
                      {Array.from({ length: DECK_PAGE_COUNT }, (_, p) => {
                        const from = p * DECKS_PER_PAGE + 1;
                        const to = Math.min(DECK_COUNT, (p + 1) * DECKS_PER_PAGE);
                        return (
                          <option key={p} value={p}>
                            {from}–{to}
                          </option>
                        );
                      })}
                    </select>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Main Crisp White GBP Formation Card */}
          <div className="gbp-form-panel">
            <div className="gbp-form-panel__main">
              {/* 5 Square 1:1 GBP Cards Side-by-Side */}
              <div className="gbp-form-slots">
                {slotCards.map((card, i) => {
                  const isLeader = i === 2;
                  const attrColor = card ? getCardAttrColor(card.attribute) : null;
                  const stars = card ? getCardStarCount(card) : 0;
                  const trained = Boolean(card?.trained_file || card?.trained_image);
                  const bandShort = card?.band_folder?.slice(0, 1).toUpperCase() || "★";
                  return (
                    <button
                      key={i}
                      type="button"
                      className={cn(
                        "gbp-card-slot",
                        isLeader && "gbp-card-slot--leader",
                        stars >= 4 && "gbp-card-slot--holo"
                      )}
                      onClick={() => setPickerSlot(i)}
                      aria-label={
                        card
                          ? `${isLeader ? "队长 " : ""}${card.character_name_cn || card.character_name_jp}`
                          : `选择槽位 ${i + 1}`
                      }
                    >
                      {isLeader ? (
                        <span className="gbp-card-slot__leader-ribbon">
                          {locale === "en" ? "LEADER" : locale === "ja" ? "リーダー" : "队长"}
                        </span>
                      ) : null}

                      <span className="gbp-card-slot__square">
                        {card ? (
                          <GbpCardThumb card={card} alt={getCardName(card, locale)} />
                        ) : (
                          <span className="gbp-card-slot__plus">+</span>
                        )}

                        {card ? (
                          <>
                            <span className="gbp-card-slot__band-mark" aria-hidden>
                              {bandShort}
                            </span>
                            {attrColor ? (
                              <span
                                className="gbp-card-slot__attr"
                                style={{ background: attrColor }}
                                aria-hidden
                              >
                                <AttrGlyph attr={card.attribute} />
                              </span>
                            ) : null}
                            <GbpStarStack count={stars} trained={trained} />
                            <span className="gbp-card-slot__lv" aria-hidden>
                              Lv. {stars >= 5 ? 60 : stars === 4 ? 60 : stars === 3 ? 50 : 30}
                            </span>
                          </>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right-Side Clean GBP Stats (No nested gray box!) */}
              <div className="gbp-form-stats">
                <div className="gbp-form-stats__total">
                  <span className="gbp-form-stats__total-label">
                    <span className="gbp-form-stats__guitar" aria-hidden>
                      ★
                    </span>
                    综合能力
                  </span>
                  <strong className="gbp-form-stats__total-num">
                    {summary.total.toLocaleString()}
                  </strong>
                </div>
                <div className="gbp-form-stats__line">
                  <span className="gbp-form-stats__tag gbp-form-stats__tag--perf">演出</span>
                  <span className="gbp-form-stats__val">{summary.perf.toLocaleString()}</span>
                </div>
                <div className="gbp-form-stats__line">
                  <span className="gbp-form-stats__tag gbp-form-stats__tag--tech">技巧</span>
                  <span className="gbp-form-stats__val">{summary.tech.toLocaleString()}</span>
                </div>
                <div className="gbp-form-stats__line">
                  <span className="gbp-form-stats__tag gbp-form-stats__tag--vis">形象</span>
                  <span className="gbp-form-stats__val">{summary.vis.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Slim Pink Bonus Ribbon Bar */}
            <div className="gbp-form-bonus">
              <div className="gbp-form-bonus__cells">
                {summary.slotBonuses.map((b, i) => (
                  <span key={i}>+{b}%</span>
                ))}
              </div>
              <div className="gbp-form-bonus__cap">
                <span>活动加成</span>
                <strong>+{summary.totalBonus}%</strong>
              </div>
            </div>

            {/* Bottom Compact Game Buttons + Dark Event/Namecard Bar */}
            <div className="gbp-form-footer">
              <div className="gbp-form-btn-group">
                <button
                  type="button"
                  className="gbp-form-soft-btn gbp-form-soft-btn--accent"
                  onClick={() => setRecommendOpen(true)}
                >
                  推荐编组
                </button>
                <button type="button" className="gbp-form-soft-btn" onClick={randomDreamTeam}>
                  跨团随机
                </button>
                <button type="button" className="gbp-form-soft-btn" onClick={clearDeck}>
                  重置
                </button>
              </div>

              <div className="gbp-form-dark-pill">
                <span className="gbp-form-dark-pill__badge">应援名片</span>
                <span className="gbp-form-dark-pill__song">♪ {activeDeck.favoriteSong}</span>
                <button
                  type="button"
                  className="gbp-form-dark-pill__edit"
                  onClick={() => setExportOpen((v) => !v)}
                >
                  {exportOpen ? "收起设置" : "编辑曲目/宣言"}
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  className="gbp-form-dark-pill__export"
                  onClick={() => void exportNamecardPng()}
                >
                  {exporting ? "生成中…" : "导出 PNG"}
                </button>
              </div>
            </div>

            {exportOpen ? (
              <div className="gbp-form-export-drawer">
                <select
                  aria-label="Favorite song"
                  className="formation-song-select"
                  value={activeDeck.favoriteSong}
                  onChange={(e) => updateActiveDeck({ favoriteSong: e.target.value })}
                >
                  {!songs.some((s) => getSongTitle(s, locale) === activeDeck.favoriteSong) ? (
                    <option value={activeDeck.favoriteSong}>{activeDeck.favoriteSong}</option>
                  ) : null}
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
            ) : null}

            {toast ? <p className="formation-toast">{toast}</p> : null}
          </div>

          {/* Band-Themed Acrylic Stand + Live Stage Spotlight Pedestals */}
          <div className="gbp-form-stage" aria-label="Standing band members">
            {slotCards.map((card, i) => {
              const isLeader = i === 2;
              const bandTheme = card?.band_folder ? getBandByFolder(card.band_folder) : undefined;
              const bandSlug = bandTheme?.slug ?? "empty";
              const pedestalStyle = {
                "--pedestal-primary": bandTheme?.colors.primary ?? "var(--brand-pink)",
                "--pedestal-secondary": bandTheme?.colors.secondary ?? "var(--brand-pink-light)",
                "--pedestal-accent": bandTheme?.colors.accent ?? "var(--brand-peach)",
                "--pedestal-glow": bandTheme?.colors.glow ?? "rgba(255, 90, 122, 0.35)",
                ...(bandTheme
                  ? { "--pedestal-emblem": `url("${assetUrl(`/icons/bands/${bandTheme.slug}.svg`)}")` }
                  : {}),
              } as CSSProperties;

              return (
                <div
                  key={i}
                  className={cn(
                    "gbp-form-stage__spot",
                    isLeader && "gbp-form-stage__spot--leader",
                    bandTheme && "has-band"
                  )}
                  data-band={bandSlug}
                  style={pedestalStyle}
                >
                  <span className="gbp-form-stage__beam" aria-hidden />
                  <div className="gbp-form-stage__chibi">
                    {card?.character_id ? (
                      <StageChibiStand
                        characterId={card.character_id}
                        sdResourceName={card.sd_resource_name}
                        alt={card.character_name_cn || card.character_name_jp || ""}
                      />
                    ) : (
                      <span className="gbp-form-stage__empty" aria-hidden>
                        ★
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      "gbp-form-stage__pedestal",
                      isLeader && "gbp-form-stage__pedestal--leader"
                    )}
                    data-band={bandSlug}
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
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* GBP Auto-Recommend Filter Modal */}
      {recommendOpen ? (
        <div className="card-detail-backdrop" onClick={() => setRecommendOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="推荐编组筛选条件"
            className="gbp-rec-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="gbp-rec-modal__head">
              <div>
                <span className="gbp-rec-modal__badge">AUTO FORMATION</span>
                <h3 className="gbp-rec-modal__title">推荐编组条件设定</h3>
              </div>
              <button
                type="button"
                className="formation-picker-close"
                aria-label={t("common.close")}
                onClick={() => setRecommendOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="gbp-rec-modal__body">
              <div className="gbp-rec-section">
                <p className="gbp-rec-section__label">属性类型（Type）</p>
                <div className="gbp-rec-chips">
                  {RECOMMEND_ATTRS.map((attr) => {
                    const active = recommendOpts.attr === attr.id;
                    return (
                      <button
                        key={attr.id}
                        type="button"
                        className={cn("gbp-rec-chip", active && "is-active")}
                        style={active ? { borderColor: attr.color, color: attr.color } : undefined}
                        onClick={() => setRecommendOpts((prev) => ({ ...prev, attr: attr.id }))}
                      >
                        {attr.id !== "all" ? (
                          <span className="gbp-rec-chip__dot" style={{ background: attr.color }} aria-hidden>
                            <AttrGlyph attr={attr.id} />
                          </span>
                        ) : null}
                        <span>{attr.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="gbp-rec-section">
                <p className="gbp-rec-section__label">指定乐队（Band）</p>
                <div className="gbp-rec-chips">
                  <button
                    type="button"
                    className={cn("gbp-rec-chip", recommendOpts.band === "all" && "is-active")}
                    onClick={() => setRecommendOpts((prev) => ({ ...prev, band: "all" }))}
                  >
                    不指定（跨团最优）
                  </button>
                  {BAND_THEMES.map((b) => {
                    const active = recommendOpts.band === b.folder;
                    return (
                      <button
                        key={b.slug}
                        type="button"
                        className={cn("gbp-rec-chip", active && "is-active")}
                        style={active ? { borderColor: b.colors.primary, color: b.colors.primary } : undefined}
                        onClick={() => setRecommendOpts((prev) => ({ ...prev, band: b.folder }))}
                      >
                        <span
                          className="gbp-rec-chip__swatch"
                          style={{ background: b.colors.primary }}
                          aria-hidden
                        />
                        <span>{getBandName(b, locale)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="gbp-rec-section">
                <p className="gbp-rec-section__label">编组优先方针（Priority）</p>
                <div className="gbp-rec-chips">
                  {RECOMMEND_PRIORITIES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={cn("gbp-rec-chip", recommendOpts.priority === p.id && "is-active")}
                      onClick={() => setRecommendOpts((prev) => ({ ...prev, priority: p.id }))}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="gbp-rec-row">
                <div className="gbp-rec-section">
                  <p className="gbp-rec-section__label">稀有度偏好</p>
                  <div className="gbp-rec-chips">
                    {(
                      [
                        ["all", "不限"],
                        ["5", "★5 优先"],
                        ["4", "★4 以上"],
                        ["3", "★3 以上"],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={cn("gbp-rec-chip", recommendOpts.minStar === val && "is-active")}
                        onClick={() => setRecommendOpts((prev) => ({ ...prev, minStar: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gbp-rec-section">
                  <p className="gbp-rec-section__label">附加偏好</p>
                  <div className="gbp-rec-toggles">
                    <label className="gbp-rec-toggle">
                      <input
                        type="checkbox"
                        checked={recommendOpts.trainedOnly}
                        onChange={(e) =>
                          setRecommendOpts((prev) => ({ ...prev, trainedOnly: e.target.checked }))
                        }
                      />
                      <span>优先已特训（觉醒卡面）</span>
                    </label>
                    <label className="gbp-rec-toggle">
                      <input
                        type="checkbox"
                        checked={recommendOpts.preferSpecial}
                        onChange={(e) =>
                          setRecommendOpts((prev) => ({ ...prev, preferSpecial: e.target.checked }))
                        }
                      />
                      <span>优先限定 / Fes / 闪卡</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="gbp-rec-modal__foot">
              <button
                type="button"
                className="gbp-form-soft-btn"
                onClick={() => setRecommendOpts(DEFAULT_RECOMMEND_OPTIONS)}
              >
                重置条件
              </button>
              <div className="gbp-rec-modal__actions">
                <button
                  type="button"
                  className="gbp-form-soft-btn"
                  onClick={() => setRecommendOpen(false)}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="gbp-rec-confirm-btn"
                  onClick={() => applyRecommendedBand(recommendOpts)}
                >
                  ★ 决定编组
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Card Picker Modal */}
      {pickerSlot !== null ? (
        <div className="card-detail-backdrop" onClick={() => setPickerSlot(null)}>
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
                <span className="formation-picker-count">（共 {pickerCardsAll.length} 张）</span>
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
              <select
                value={filterStar}
                onChange={(e) => setFilterStar(e.target.value)}
                className="formation-picker-select"
              >
                <option value="all">全部星级</option>
                <option value="5">★★★★★ (5★)</option>
                <option value="4">★★★★ (4★)</option>
                <option value="3">★★★ (3★)</option>
                <option value="2">★★ (2★)</option>
                <option value="1">★ (1★)</option>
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
              {pickerCards.map((c) => {
                const attrColor = getCardAttrColor(c.attribute);
                const stars = getCardStarCount(c);
                const trained = Boolean(c.trained_file || c.trained_image);
                const bandShort = c.band_folder?.slice(0, 1).toUpperCase() || "★";
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={cn("formation-picker-card", stars >= 4 && "formation-picker-card--holo")}
                    onClick={() => setSlotCard(pickerSlot, c.id)}
                    title={`${c.character_name_cn || c.character_name_jp} - ${getCardName(c, locale)}`}
                  >
                    <span className="formation-picker-card__art">
                      <GbpCardThumb card={c} alt={getCardName(c, locale)} />
                      <span className="gbp-card-slot__band-mark" aria-hidden>
                        {bandShort}
                      </span>
                      {attrColor ? (
                        <span
                          className="gbp-card-slot__attr"
                          style={{ background: attrColor }}
                          aria-hidden
                        >
                          <AttrGlyph attr={c.attribute} />
                        </span>
                      ) : null}
                      <GbpStarStack count={stars} trained={trained} />
                    </span>
                    <span className="formation-picker-card__meta">
                      <strong>{c.character_name_cn || c.character_name_jp}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
