"use client";

import { useEffect, useMemo, useState } from "react";
import { SdPoseOverview } from "@/components/characters/SdPoseOverview";
import { SdSpriteFrame } from "@/components/characters/SdSpriteFrame";
import { getCharacterSdCandidates, getSchoolUniformSdCandidates } from "@/lib/bestdori-assets";
import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

const sizeClass: Record<Size, string> = {
  sm: "character-chibi--sm",
  md: "character-chibi--md",
  lg: "character-chibi--lg",
};

/** 成员页校服 Q 版 — 默认展示，可点击放大 */
export function CharacterChibiAvatar({
  characterId,
  className,
  size = "md",
  alt = "",
}: {
  characterId: number;
  className?: string;
  size?: Size;
  alt?: string;
}) {
  const urls = useMemo(() => getSchoolUniformSdCandidates(characterId), [characterId]);
  const [urlIndex, setUrlIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setUrlIndex(0);
      setHidden(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [characterId, urls]);

  if (hidden || urlIndex >= urls.length) return null;

  const activeUrl = urls[urlIndex];

  return (
    <>
      <div className={cn("character-chibi character-chibi--interactive", sizeClass[size], className)}>
        <SdSpriteFrame
          src={activeUrl}
          alt={alt}
          contain
          className="character-chibi__frame"
          onError={() => {
            if (urlIndex + 1 < urls.length) setUrlIndex((i) => i + 1);
            else setHidden(true);
          }}
        />
        <button
          type="button"
          className="character-chibi__zoom"
          aria-label={alt ? `${alt} Q版总览` : "Q版总览"}
          onClick={() => setPreviewOpen(true)}
        >
          <svg viewBox="0 0 20 20" className="ui-inline-svg" fill="none" aria-hidden>
            <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M13.2 13.2 17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {previewOpen ? (
        <SdPoseOverview src={activeUrl} alt={alt} caption={alt} onClose={() => setPreviewOpen(false)} />
      ) : null}
    </>
  );
}

/** 卡面详情 Q 版 — 默认站姿，点击查看 Bestdori 四态总览 */
export function CardSdFigurePreview({
  characterId,
  sdResourceName,
  alt = "",
  className,
}: {
  characterId: number;
  sdResourceName?: string | null;
  alt?: string;
  className?: string;
}) {
  const urls = useMemo(
    () => getCharacterSdCandidates(characterId, sdResourceName),
    [characterId, sdResourceName]
  );
  const [urlIndex, setUrlIndex] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setUrlIndex(0);
      setHidden(false);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [characterId, sdResourceName, urls]);

  if (hidden || urlIndex >= urls.length) return null;

  const activeUrl = urls[urlIndex];

  return (
    <>
      <div className={cn("card-sd-preview", className)}>
        <SdSpriteFrame
          key={activeUrl}
          src={activeUrl}
          alt={alt}
          contain
          className="card-sd-preview__frame"
          onError={() => {
            if (urlIndex + 1 < urls.length) setUrlIndex((i) => i + 1);
            else setHidden(true);
          }}
        />
        <button
          type="button"
          className="card-sd-preview__zoom"
          aria-label={alt ? `${alt} Q版总览` : "Q版总览"}
          onClick={() => setPreviewOpen(true)}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
      </div>

      {previewOpen ? (
        <SdPoseOverview
          src={activeUrl}
          alt={alt}
          caption={alt}
          onClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </>
  );
}
