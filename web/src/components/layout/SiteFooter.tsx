"use client";

import Link from "next/link";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { VisitorCount } from "@/components/analytics/VisitorCount";

export function SiteFooter() {
  const { t, locale } = useLocale();

  const links = [
    { href: "/", label: t("nav.home") },
    { href: "/bands/", label: t("nav.bands") },
    { href: "/music/", label: t("nav.music") },
    { href: "/costumes/", label: t("nav.costumes") },
    { href: "/events/", label: t("nav.events") },
    { href: "/ranking/", label: locale === "en" ? "Tiering Hub" : locale === "ja" ? "ランキング" : "冲榜中心" },
    { href: "/ranking/?tab=degrees", label: locale === "en" ? "Ranking Titles" : locale === "ja" ? "称号牌子" : "称号牌子" },
    { href: "/ranking/?tab=stamps", label: locale === "en" ? "Multi-Live Stamps" : locale === "ja" ? "協力スタンプ" : "协力表情包" },
    { href: "/comics/", label: locale === "en" ? "4-Koma" : locale === "ja" ? "4コマ漫画" : "官方四格" },
    { href: "/relations/", label: locale === "en" ? "Relations" : locale === "ja" ? "相関図" : "人物关系图" },
    { href: "/pilgrimage/", label: locale === "en" ? "Pilgrimage" : locale === "ja" ? "聖地巡礼" : "圣地巡礼" },
    { href: "/championship/", label: t("nav.championship") },
    { href: "/favorites/", label: t("nav.favorites") },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer__penlight-ribbon" aria-hidden>
        <span className="site-footer__penlight-star">★</span>
      </div>
      <div className="site-footer__inner page-container">
        <div className="site-footer__brand">
          <p className="site-footer__title">{t("footer.title")}</p>
          <p className="site-footer__subtitle">{t("footer.subtitle")}</p>
        </div>

        <nav className="site-footer__nav" aria-label={t("footer.title")}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} prefetch={false} className="site-footer__link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="site-footer__meta">
          <VisitorCount />
          <p className="site-footer__disclaimer">
            {t("footer.disclaimer")}
            <br />
            ©BanG Dream! Project ©Bushiroad
          </p>
        </div>
      </div>
    </footer>
  );
}
