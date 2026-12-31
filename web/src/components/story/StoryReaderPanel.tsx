"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { CHARACTER_COLORS } from "@/lib/character-colors";
import { cn } from "@/lib/utils";

type StoryRegion = "cn" | "jp" | "en";

interface StoryChapter {
  id: string;
  scenarioId: string;
  caption: string;
  title: string;
  synopsis?: string;
}

interface DialogueLine {
  speaker: string;
  body: string;
  characterId?: number;
}

function pickLocalizedArray(arr: Array<string | null> | undefined, region: StoryRegion): string {
  if (!Array.isArray(arr)) return "";
  // Bestdori order: [jp, en, tw, cn, kr]
  const order =
    region === "cn" ? [3, 2, 0, 1] : region === "en" ? [1, 0, 3, 2] : [0, 3, 1, 2];
  for (const idx of order) {
    const val = arr[idx];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return "";
}

async function fetchJsonWithFallback<T>(paths: string[]): Promise<T | null> {
  for (const url of paths) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("text/html")) continue;
      return (await res.json()) as T;
    } catch {
      // try next
    }
  }
  return null;
}

export function StoryReaderPanel({
  mode,
  eventId,
  cardId,
  compact = false,
}: {
  mode: "event" | "card";
  eventId?: number;
  cardId?: number | null;
  compact?: boolean;
}) {
  const { locale } = useLocale();
  const [region, setRegion] = useState<StoryRegion>(locale === "ja" ? "jp" : locale === "en" ? "en" : "cn");
  const [expanded, setExpanded] = useState(!compact);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [chapters, setChapters] = useState<StoryChapter[]>([]);
  const [resourceSetName, setResourceSetName] = useState<string>("");
  const [activeChapterId, setActiveChapterId] = useState<string>("");
  const [loadingLines, setLoadingLines] = useState(false);
  const [lines, setLines] = useState<DialogueLine[]>([]);
  const [errorText, setErrorText] = useState<string>("");

  // 1. Load Event or Card chapter index from Bestdori API
  useEffect(() => {
    if (!expanded) return;
    if (mode === "event" && !eventId) return;
    if (mode === "card" && !cardId) return;

    let cancelled = false;
    setLoadingMeta(true);
    setErrorText("");
    setChapters([]);
    setLines([]);

    const apiPath = mode === "event" ? `events/${eventId}.json` : `cards/${cardId}.json`;
    void fetchJsonWithFallback<Record<string, unknown>>([
      `/bestdori-api/${apiPath}`,
      `https://bestdori.com/api/${apiPath}`,
    ]).then((data) => {
      if (cancelled) return;
      setLoadingMeta(false);
      if (!data) {
        setErrorText(locale === "en" ? "Could not load story index." : "暂未拉取到剧情目录（可点击下方 Bestdori 链接查看）。");
        return;
      }

      if (mode === "event") {
        const rawStories = Array.isArray(data.stories) ? (data.stories as Array<Record<string, unknown>>) : [];
        const parsed: StoryChapter[] = rawStories.map((st, idx) => ({
          id: String(st.scenarioId || idx),
          scenarioId: String(st.scenarioId || ""),
          caption: pickLocalizedArray(st.caption as Array<string | null>, region) || `EP.${idx + 1}`,
          title: pickLocalizedArray(st.title as Array<string | null>, region) || `Chapter ${idx + 1}`,
          synopsis: pickLocalizedArray(st.synopsis as Array<string | null>, region),
        }));
        setChapters(parsed);
        if (parsed[0]) setActiveChapterId(parsed[0].id);
      } else {
        const resName = typeof data.resourceSetName === "string" ? data.resourceSetName : "";
        setResourceSetName(resName);
        const episodesObj = data.episodes as { entries?: Array<Record<string, unknown>> } | undefined;
        const rawEntries = Array.isArray(episodesObj?.entries) ? episodesObj.entries : [];
        const parsed: StoryChapter[] = rawEntries.map((ep, idx) => ({
          id: String(ep.scenarioId || ep.episodeId || idx),
          scenarioId: String(ep.scenarioId || ""),
          caption: idx === 0 ? (locale === "en" ? "Episode 1" : "个人剧情 1") : locale === "en" ? "Memorial" : "纪念剧情",
          title: pickLocalizedArray(ep.title as Array<string | null>, region) || `Episode ${idx + 1}`,
        }));
        setChapters(parsed);
        if (parsed[0]) setActiveChapterId(parsed[0].id);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [expanded, mode, eventId, cardId, region, locale]);

  const activeChapter = useMemo(
    () => chapters.find((c) => c.id === activeChapterId) || chapters[0] || null,
    [chapters, activeChapterId]
  );

  // 2. Load Scenario dialogue lines
  useEffect(() => {
    if (!expanded || !activeChapter || !activeChapter.scenarioId) return;
    let cancelled = false;
    setLoadingLines(true);
    setLines([]);
    setErrorText("");

    const scenarioFile = `Scenario${activeChapter.scenarioId}.asset`;
    const regionsToTry: StoryRegion[] = [
      region,
      ...(["cn", "jp", "en"] as StoryRegion[]).filter((r) => r !== region),
    ];

    const assetUrls: string[] = [];
    for (const r of regionsToTry) {
      const relPath =
        mode === "event"
          ? `${r}/scenario/eventstory/event${eventId}_rip/${scenarioFile}`
          : resourceSetName
            ? `${r}/characters/resourceset/${resourceSetName}_rip/${scenarioFile}`
            : "";
      if (!relPath) continue;
      assetUrls.push(`/bestdori-assets/${relPath}`);
      assetUrls.push(`https://bestdori.com/assets/${relPath}`);
    }

    void fetchJsonWithFallback<{ Base?: { talkData?: Array<Record<string, unknown>> } }>(assetUrls).then(
      (payload) => {
        if (cancelled) return;
        setLoadingLines(false);
        const talkData = payload?.Base?.talkData;
        if (!Array.isArray(talkData) || !talkData.length) {
          setErrorText(
            locale === "en"
              ? "Scenario transcript unavailable on mirror; open on Bestdori below."
              : "当前区服镜像暂无该章节对话脚本，可切换区服或点击右侧前往 Bestdori 完整阅读。"
          );
          return;
        }
        const parsed: DialogueLine[] = talkData
          .map((entry) => {
            const chars = Array.isArray(entry.talkCharacters)
              ? (entry.talkCharacters as Array<{ characterId?: number }>)
              : [];
            return {
              speaker: String(entry.windowDisplayName || "").trim() || "—",
              body: String(entry.body || "").trim(),
              characterId: chars[0]?.characterId,
            };
          })
          .filter((l) => Boolean(l.body));
        setLines(parsed);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [expanded, activeChapter, mode, eventId, resourceSetName, region, locale]);

  if (mode === "card" && !cardId) return null;

  const bestdoriStoryUrl =
    mode === "event"
      ? `https://bestdori.com/tool/storyviewer/event/${region}/${eventId}`
      : `https://bestdori.com/info/cards/${cardId}`;

  if (compact && !expanded) {
    return (
      <div className="mt-3 flex justify-start">
        <button
          type="button"
          className="museum-pill-btn !text-xs"
          onClick={() => setExpanded(true)}
        >
          📖 {locale === "en" ? "Read Card Episodes" : locale === "ja" ? "カードエピソードを読む" : "阅读卡面个人剧情"}
        </button>
      </div>
    );
  }

  return (
    <div className={cn("museum-card-panel flex flex-col gap-4", compact && "mt-4 !p-4")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[var(--text-primary)]">
            {mode === "event"
              ? locale === "en"
                ? "Event Story Reader"
                : locale === "ja"
                  ? "イベントストーリー"
                  : "活动剧情气泡阅读器"
              : locale === "en"
                ? "Card Personal Episodes"
                : locale === "ja"
                  ? "カードエピソード"
                  : "卡面个人剧情阅读器"}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "en"
              ? "Bubble dialogue archive powered by Bestdori scenario data"
              : "支持中 / 日 / 英三服切换，按角色主题色呈现对话气泡"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["cn", "jp", "en"] as StoryRegion[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-bold uppercase transition",
                region === r
                  ? "bg-[var(--brand-pink-cta)] text-white"
                  : "border border-[var(--glass-border)] text-[var(--text-secondary)]"
              )}
            >
              {r}
            </button>
          ))}
          <a
            href={bestdoriStoryUrl}
            target="_blank"
            rel="noreferrer"
            className="museum-pill-btn !py-1 !text-xs"
          >
            Bestdori ↗
          </a>
          {compact && (
            <button type="button" className="museum-pill-btn !py-1 !text-xs" onClick={() => setExpanded(false)}>
              {locale === "en" ? "Hide" : "收起"}
            </button>
          )}
        </div>
      </div>

      {/* Chapter selector */}
      {chapters.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChapterId(ch.id)}
              className={cn(
                "events-band-pill",
                activeChapter?.id === ch.id && "is-active"
              )}
            >
              <span>{ch.caption}:</span>
              <span>{ch.title}</span>
            </button>
          ))}
        </div>
      )}

      {activeChapter?.synopsis && (
        <p className="rounded-xl bg-[var(--museum-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong>{locale === "en" ? "Synopsis" : "章节简介"}：</strong>
          {activeChapter.synopsis}
        </p>
      )}

      {/* Dialogue bubbles */}
      {loadingMeta || loadingLines ? (
        <p className="py-6 text-center text-xs font-semibold text-[var(--text-muted)]">
          {locale === "en" ? "Loading scenario dialogue..." : "正在加载剧情对话数据..."}
        </p>
      ) : lines.length > 0 ? (
        <div className="story-reader-list">
          {lines.map((line, i) => {
            const color =
              (line.characterId && CHARACTER_COLORS[line.characterId]) || "#ff5a7a";
            return (
              <div
                key={i}
                className="story-bubble"
                style={{ "--speaker-color": color } as React.CSSProperties}
              >
                <div className="story-bubble__speaker">{line.speaker}</div>
                <div className="story-bubble__text">{line.body}</div>
              </div>
            );
          })}
        </div>
      ) : errorText ? (
        <p className="py-4 text-center text-xs text-[var(--text-muted)]">{errorText}</p>
      ) : null}
    </div>
  );
}
