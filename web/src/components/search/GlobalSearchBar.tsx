"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { useGlobalSearch } from "@/components/search/GlobalSearchProvider";
import { AssetImage } from "@/components/ui/AssetImage";
import { BandLogo } from "@/components/ui/BandLogo";
import { isCardListPath, searchNavigation, type NavSearchHit } from "@/lib/card-search";
import { getBandBySlug } from "@/lib/themes";
import { cn } from "@/lib/utils";

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="global-search-icon" aria-hidden>
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M20 20l-3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="global-search-clear-icon" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SearchHitThumb({ hit }: { hit: NavSearchHit }) {
  if (hit.thumbKind === "band-logo" && hit.bandSlug) {
    const band = getBandBySlug(hit.bandSlug);
    if (band) {
      return (
        <span className="global-search-result-thumb global-search-result-thumb--logo">
          <BandLogo band={band} size="sm" />
        </span>
      );
    }
  }

  if (hit.thumbKind === "image" && hit.thumb) {
    return (
      <span className="global-search-result-thumb">
        <AssetImage src={hit.thumb} alt="" variant="thumb" className="global-search-result-thumb__img" />
      </span>
    );
  }

  return (
    <span className="global-search-result-thumb global-search-result-thumb--fallback" aria-hidden>
      {hit.type === "page" ? "✦" : hit.label.slice(0, 1)}
    </span>
  );
}

export function GlobalSearchBar({ className }: { className?: string }) {
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale } = useLocale();
  const { query, setQuery, clearQuery, hasQuery } = useGlobalSearch();
  const [focused, setFocused] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const onCardPage = isCardListPath(pathname);
  const navHits = useMemo(
    () => (hasQuery ? searchNavigation(query, 8, locale) : []),
    [hasQuery, query, locale]
  );
  const showDropdown = open && hasQuery && !onCardPage;

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onGlobalKeyDown);
    };
  }, []);

  const safeActiveIndex =
    showDropdown && navHits.length > 0 && activeIndex >= 0 && activeIndex < navHits.length
      ? activeIndex
      : -1;

  const typeLabel = (type: "band" | "character" | "page") =>
    type === "band" ? t("search.typeBand") : type === "character" ? t("search.typeMember") : t("search.typePage");

  return (
    <div ref={rootRef} className={cn("global-search", className)}>
      <label
        htmlFor={inputId}
        className={cn("global-search-field", focused && "global-search-field--focused", hasQuery && "global-search-field--filled")}
      >
        <SearchIcon />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => {
            setFocused(true);
            if (hasQuery) setOpen(true);
          }}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              setActiveIndex(-1);
              inputRef.current?.blur();
              return;
            }
            if (!showDropdown || navHits.length === 0) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActiveIndex((prev) => (prev + 1) % navHits.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActiveIndex((prev) => (prev <= 0 ? navHits.length - 1 : prev - 1));
            } else if (event.key === "Enter" && safeActiveIndex >= 0) {
              event.preventDefault();
              const chosen = navHits[safeActiveIndex];
              if (chosen) {
                setOpen(false);
                setActiveIndex(-1);
                router.push(chosen.href);
              }
            }
          }}
          placeholder={t("search.placeholder")}
          className="global-search-input"
          autoComplete="off"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={`${inputId}-results`}
          aria-activedescendant={safeActiveIndex >= 0 ? `${inputId}-opt-${safeActiveIndex}` : undefined}
        />
        {!hasQuery && !focused && (
          <kbd className="global-search-kbd" aria-hidden>
            /
          </kbd>
        )}
        {hasQuery && (
          <button
            type="button"
            className="global-search-clear"
            aria-label={t("search.clear")}
            onClick={() => {
              clearQuery();
              setOpen(false);
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
          >
            <ClearIcon />
          </button>
        )}
      </label>

      {showDropdown && (
        <ul id={`${inputId}-results`} className="global-search-results" role="listbox">
          {navHits.length === 0 ? (
            <li className="global-search-empty cute-empty cute-empty--inline">
              <span className="cute-empty__doodle cute-empty__doodle--star" aria-hidden />
              <span className="cute-empty__title">{t("search.noResults")}</span>
            </li>
          ) : (
            navHits.map((hit, idx) => (
              <li
                key={`${hit.type}-${hit.href}`}
                id={`${inputId}-opt-${idx}`}
                role="option"
                aria-selected={idx === safeActiveIndex}
              >
                <Link
                  href={hit.href}
                  className={cn("global-search-result", idx === safeActiveIndex && "global-search-result--active")}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    setOpen(false);
                    setActiveIndex(-1);
                  }}
                >
                  <SearchHitThumb hit={hit} />
                  <span className="global-search-result-body">
                    <span className="global-search-result-label">{hit.label}</span>
                    <span className="global-search-result-sub">{hit.sublabel}</span>
                  </span>
                  <span className="global-search-result-type">{typeLabel(hit.type)}</span>
                </Link>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
