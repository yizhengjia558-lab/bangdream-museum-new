"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { useMusicPlayer } from "@/components/music/MusicPlayerProvider";
import { GlobalSearchBar } from "@/components/search/GlobalSearchBar";
import { DisplaySettingsPopover } from "@/components/layout/DisplaySettingsPopover";

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const exploreRef = useRef<HTMLDivElement>(null);
  const { t, locale } = useLocale();
  const { count: cardFavoriteCount } = useFavorites();
  const { favoriteIds } = useMusicPlayer();
  const favoriteCount = cardFavoriteCount + favoriteIds.length;

  const EXPLORE_ITEMS = [
    { href: "/costumes/", label: t("nav.costumes"), match: (p: string) => p.startsWith("/costumes") },
    { href: "/comics/", label: locale === "en" ? "4-Koma" : locale === "ja" ? "4コマ漫画" : "官方四格", match: (p: string) => p.startsWith("/comics") },
    { href: "/relations/", label: locale === "en" ? "Relations" : locale === "ja" ? "相関図" : "人物关系图", match: (p: string) => p.startsWith("/relations") },
    { href: "/pilgrimage/", label: locale === "en" ? "Pilgrimage" : locale === "ja" ? "聖地巡礼" : "圣地巡礼", match: (p: string) => p.startsWith("/pilgrimage") },
    { href: "/championship/", label: t("nav.championship"), match: (p: string) => p.startsWith("/championship") },
  ];
  const exploreActive = EXPLORE_ITEMS.some((item) => item.match(pathname));

  const MOBILE_EXTRA = [
    {
      href: "/ranking/",
      label: locale === "en" ? "Tiering Hub" : locale === "ja" ? "ランキング" : "冲榜中心",
      match: (p: string) => p.startsWith("/ranking") || p.startsWith("/formation") || p.startsWith("/stamps"),
    },
    { href: "/events/", label: t("nav.events"), match: (p: string) => p.startsWith("/events") },
    { href: "/comics/", label: locale === "en" ? "4-Koma" : locale === "ja" ? "4コマ漫画" : "官方四格", match: (p: string) => p.startsWith("/comics") },
    { href: "/relations/", label: locale === "en" ? "Relations" : locale === "ja" ? "相関図" : "人物关系图", match: (p: string) => p.startsWith("/relations") },
    { href: "/pilgrimage/", label: locale === "en" ? "Pilgrimage" : locale === "ja" ? "聖地巡礼" : "圣地巡礼", match: (p: string) => p.startsWith("/pilgrimage") },
    { href: "/championship/", label: t("nav.championship"), match: (p: string) => p.startsWith("/championship") },
  ];
  const mobileExtraActive = MOBILE_EXTRA.some((item) => item.match(pathname));

  const NAV = [
    { href: "/", label: t("nav.home"), match: (p: string) => p === "/" || p === "" },
    { href: "/bands/", label: t("nav.bands"), match: (p: string) => p.startsWith("/bands") || p.startsWith("/characters") },
    { href: "/music/", label: t("nav.music"), match: (p: string) => p.startsWith("/music") },
    { href: "/events/", label: t("nav.events"), match: (p: string) => p.startsWith("/events") },
    {
      href: "/ranking/",
      label: locale === "en" ? "Tiering" : locale === "ja" ? "ランキング" : "冲榜",
      match: (p: string) => p.startsWith("/ranking") || p.startsWith("/formation") || p.startsWith("/stamps"),
    },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !exploreOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (mobileMenuOpen && !mobileMenuRef.current?.contains(target)) setMobileMenuOpen(false);
      if (exploreOpen && !exploreRef.current?.contains(target)) setExploreOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setExploreOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen, exploreOpen]);

  return (
    <header className="global-site-header pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-2 sm:px-6 sm:pt-3">
      <div
        className={cn(
          "glass-dock global-header-dock console-dock pointer-events-auto w-full max-w-7xl",
          scrolled && "glass-dock-scrolled"
        )}
      >
        <div className="global-header-top">
          <Link href="/" className="global-header-logo console-dock__brand flex shrink-0 items-center gap-2 px-2 py-1.5 sm:gap-2.5 sm:px-3 sm:py-1.5">
            <span className="bd-pick-badge" aria-hidden>
              <svg viewBox="0 0 36 36" className="bd-pick-badge__svg" fill="none">
                <defs>
                  <linearGradient id="bd-pick-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--brand-pink)" />
                    <stop offset="100%" stopColor="var(--brand-pink-light)" />
                  </linearGradient>
                </defs>
                <path
                  d="M18 3.2C10.5 3.2 5.4 7.4 5.4 13.8C5.4 22.1 13.7 30.8 18 33C22.3 30.8 30.6 22.1 30.6 13.8C30.6 7.4 25.5 3.2 18 3.2Z"
                  fill="url(#bd-pick-grad)"
                  stroke="rgba(255,255,255,0.82)"
                  strokeWidth="1.5"
                />
                <path
                  d="M18 9.2L19.95 13.6L24.75 14.08L21.12 17.24L22.2 21.95L18 19.5L13.8 21.95L14.88 17.24L11.25 14.08L16.05 13.6L18 9.2Z"
                  fill="#ffffff"
                />
              </svg>
            </span>
            <span className="hidden items-center gap-1.5 md:inline-flex">
              <span className="font-[family-name:var(--font-subtitle-active)] text-xs font-extrabold tracking-[0.02em] text-[var(--text-primary)]">
                BanG Dream!
              </span>
            </span>
          </Link>

          <GlobalSearchBar className="global-search--header" />

          <div ref={mobileMenuRef} className="mobile-more-wrap">
            <button
              type="button"
              className={cn("mobile-more-btn", (mobileMenuOpen || mobileExtraActive) && "is-active")}
              aria-expanded={mobileMenuOpen}
              aria-haspopup="menu"
              aria-label={locale === "en" ? "More pages" : locale === "ja" ? "その他のページ" : "更多页面入口"}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <span>{locale === "en" ? "More" : locale === "ja" ? "その他" : "更多"}</span>
              <svg
                viewBox="0 0 16 16"
                className={cn("mobile-more-chevron", mobileMenuOpen && "is-open")}
                fill="none"
                aria-hidden
              >
                <path
                  d="M4 6.25 8 10.25 12 6.25"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {mobileMenuOpen ? (
              <div className="mobile-more-sheet" role="menu">
                {MOBILE_EXTRA.map((item) => {
                  const active = item.match(pathname);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={false}
                      role="menuitem"
                      className={cn("mobile-more-sheet__link", active && "is-active")}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

          <nav className="global-header-nav global-header-nav--desktop flex shrink-0 items-center gap-1">
            {NAV.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={cn(
                    "global-header-link console-dock__key relative px-2.5 py-2 font-[family-name:var(--font-subtitle-active)] text-[11px] sm:px-3 sm:text-[12px]",
                    active && "global-header-link--active console-dock__key--active"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}

            <div ref={exploreRef} className="desktop-explore-wrap">
              <button
                type="button"
                className={cn(
                  "global-header-link console-dock__key desktop-explore-btn relative px-2.5 py-2 font-[family-name:var(--font-subtitle-active)] text-[11px] sm:px-3 sm:text-[12px]",
                  (exploreOpen || exploreActive) && "global-header-link--active console-dock__key--active"
                )}
                aria-expanded={exploreOpen}
                aria-haspopup="menu"
                onClick={() => setExploreOpen((v) => !v)}
              >
                <span>{locale === "en" ? "Explore" : locale === "ja" ? "探索" : "探索"}</span>
                <svg
                  viewBox="0 0 16 16"
                  className={cn("mobile-more-chevron", exploreOpen && "is-open")}
                  fill="none"
                  aria-hidden
                >
                  <path
                    d="M4 6.25 8 10.25 12 6.25"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {exploreOpen ? (
                <div className="desktop-explore-sheet" role="menu">
                  {EXPLORE_ITEMS.map((item) => {
                    const active = item.match(pathname);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={false}
                        role="menuitem"
                        className={cn("desktop-explore-sheet__link", active && "is-active")}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setExploreOpen(false)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <Link
              href="/favorites/"
              prefetch={false}
              className={cn(
                "global-header-link console-dock__key relative px-2.5 py-2 font-[family-name:var(--font-subtitle-active)] text-[11px] sm:px-3 sm:text-[12px]",
                pathname.startsWith("/favorites") && "global-header-link--active console-dock__key--active"
              )}
              aria-current={pathname.startsWith("/favorites") ? "page" : undefined}
            >
              {t("nav.favorites")}
              {favoriteCount > 0 && <span className="nav-favorites-badge">{favoriteCount}</span>}
            </Link>
          </nav>

          <DisplaySettingsPopover />
        </div>
      </div>
    </header>
  );
}
