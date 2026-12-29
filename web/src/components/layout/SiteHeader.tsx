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
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const { t, locale } = useLocale();
  const { count: cardFavoriteCount } = useFavorites();
  const { favoriteIds } = useMusicPlayer();
  const favoriteCount = cardFavoriteCount + favoriteIds.length;

  const MOBILE_EXTRA = [
    { href: "/formation/", label: locale === "en" ? "Formation" : locale === "ja" ? "バンド編成" : "编成", match: (p: string) => p.startsWith("/formation") },
    { href: "/studio/", label: locale === "en" ? "Stage Studio" : locale === "ja" ? "5人撮影" : "舞台合影", match: (p: string) => p.startsWith("/studio") },
    { href: "/profile/", label: locale === "en" ? "Profile Card" : locale === "ja" ? "名刺作成" : "邦邦名片", match: (p: string) => p.startsWith("/profile") },
    { href: "/stamps/", label: locale === "en" ? "Stamps" : locale === "ja" ? "スタンプ" : "协力表情包", match: (p: string) => p.startsWith("/stamps") },
    { href: "/comics/", label: locale === "en" ? "4-Koma" : locale === "ja" ? "4コマ漫画" : "四格漫画", match: (p: string) => p.startsWith("/comics") },
    { href: "/events/", label: t("nav.events"), match: (p: string) => p.startsWith("/events") },
    {
      href: "/championship/",
      label: t("nav.championship"),
      match: (p: string) => p.startsWith("/championship"),
    },
  ];
  const mobileExtraActive = MOBILE_EXTRA.some((item) => item.match(pathname));

  const NAV = [
    { href: "/", label: t("nav.home"), match: (p: string) => p === "/" || p === "" },
    { href: "/bands/", label: t("nav.bands"), match: (p: string) => p.startsWith("/bands") },
    { href: "/music/", label: t("nav.music"), match: (p: string) => p.startsWith("/music") },
    { href: "/costumes/", label: t("nav.costumes"), match: (p: string) => p.startsWith("/costumes") },
    { href: "/formation/", label: locale === "en" ? "Formation" : locale === "ja" ? "編成" : "编成", match: (p: string) => p.startsWith("/formation") },
    {
      href: "/championship/",
      label: t("nav.championship"),
      match: (p: string) => p.startsWith("/championship"),
    },
    { href: "/favorites/", label: t("nav.favorites"), match: (p: string) => p.startsWith("/favorites") },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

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
              const isFavorites = item.href === "/favorites/";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "global-header-link console-dock__key relative px-2.5 py-2 font-[family-name:var(--font-subtitle-active)] text-[11px] sm:px-3 sm:text-[12px]",
                    active && "global-header-link--active console-dock__key--active"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                  {isFavorites && favoriteCount > 0 && (
                    <span className="nav-favorites-badge">{favoriteCount}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <DisplaySettingsPopover />
        </div>
      </div>
    </header>
  );
}
