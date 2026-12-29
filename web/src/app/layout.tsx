import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";
import { CollectionProvider } from "@/components/collection/CollectionProvider";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { GlobalSearchProvider } from "@/components/search/GlobalSearchProvider";
import { DocumentLocale } from "@/components/i18n/DocumentLocale";
import { BangDreamPageBackground } from "@/components/effects/BangDreamPageBackground";
import { ScrollToTopButton } from "@/components/layout/ScrollToTopButton";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { VisitTracker } from "@/components/analytics/VisitTracker";
import { AsyncFonts } from "@/components/layout/AsyncFonts";
import { MusicPlayerProvider } from "@/components/music/MusicPlayerProvider";
import { MusicPlayerDock } from "@/components/music/MusicPlayerDock";
import { assetUrl } from "@/lib/utils";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Hint browsers on high-refresh displays to keep input/compositor responsive.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eae9f2" },
    { media: "(prefers-color-scheme: dark)", color: "#14101c" },
  ],
};

export const metadata: Metadata = {
  title: "BanG Dream! — Digital Character Museum",
  description: "An immersive digital museum for BanG Dream! Girls Band Party!",
  manifest: assetUrl("/manifest.webmanifest"),
  icons: {
    icon: assetUrl("/icon.svg"),
    apple: assetUrl("/icon.svg"),
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "邦邦博物馆",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="h-full" data-theme="light" data-locale="zh" data-perf="hi" suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href="https://bestdori.com" />
        <link rel="dns-prefetch" href="https://images.weserv.nl" />
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
      </head>
      <body className="theme-body flex min-h-full flex-col font-[family-name:var(--font-body-active)]">
        <AsyncFonts />
        <BangDreamPageBackground />
        <LocaleProvider>
          <DocumentLocale />
          <VisitTracker />
          <GlobalSearchProvider>
            <FavoritesProvider>
              <CollectionProvider>
                <MusicPlayerProvider>
                  <ThemeProvider>
                    <SmoothScroll>
                      <ScrollToTopButton />
                      <SiteHeader />
                      <main className="relative flex-1">{children}</main>
                      <SiteFooter />
                      <MusicPlayerDock />
                      <MobileBottomNav />
                    </SmoothScroll>
                  </ThemeProvider>
                </MusicPlayerProvider>
              </CollectionProvider>
            </FavoritesProvider>
          </GlobalSearchProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
