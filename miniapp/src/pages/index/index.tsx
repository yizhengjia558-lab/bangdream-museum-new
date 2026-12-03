import { useMemo, useState } from "react";
import { View, Text, Image, Input, ScrollView } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { PrefsBar } from "../../components/PrefsBar";
import { pageClass } from "../../components/AppTabBar";
import { bands, characters, home } from "../../lib/catalog-light";
import { bandLogoUrl, listThumbUrl } from "../../lib/assets";
import { eventDisplayName, listEventsForServer } from "../../lib/events";
import { usePrefs } from "../../lib/prefs";
import type { Character } from "../../lib/types";
import "./index.scss";

export default function IndexPage() {
  const { t, theme, locale } = usePrefs();
  const [q, setQ] = useState("");
  const recent = home.recentCards || [];
  const hotChars = useMemo(
    () =>
      (home.hotCharacterIds || [])
        .map((id) => characters.find((c) => c.id === id))
        .filter(Boolean) as Character[],
    []
  );
  const pulse = useMemo(() => listEventsForServer("cn").slice(0, 3), []);
  const mainBands = bands.filter((b) => b.group === "main");
  const otherBands = bands.filter((b) => b.group !== "main");

  useDidShow(() => {
    Taro.setNavigationBarTitle({ title: t("hero.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  function goSearch() {
    const query = q.trim();
    Taro.navigateTo({
      url: `/packageDetail/pages/search/index${query ? `?q=${encodeURIComponent(query)}` : ""}`,
    });
  }

  function renderBand(band: (typeof bands)[0]) {
    return (
      <View
        key={band.slug}
        className="band-row"
        onClick={() =>
          Taro.navigateTo({ url: `/packageDetail/pages/band-detail/index?slug=${band.slug}` })
        }
      >
        <View className="band-row__swatch" style={{ background: band.primary }} />
        {band.bestdoriLogoId ? (
          <Image
            className="band-row__logo"
            mode="aspectFit"
            src={bandLogoUrl(band.bestdoriLogoId)}
            lazyLoad
          />
        ) : null}
        <View className="band-row__body">
          <Text className="band-row__name">{band.name}</Text>
          <Text className="band-row__tag">{band.tagline}</Text>
        </View>
        <Text className="band-row__chev">›</Text>
      </View>
    );
  }

  return (
    <View className={pageClass(theme, "home-page")}>
      <PrefsBar />

      <View className="hero-block">
        <Text className="page-eyebrow">{t("hero.eyebrow")}</Text>
        <Text className="hero-block__title">{t("hero.title")}</Text>
        <Text className="hero-block__sub">{t("hero.subtitle")}</Text>
        <Text className="hero-block__tag">{t("hero.tagline")}</Text>

        <Text className="section-title" style={{ marginTop: "24px", marginBottom: "8px" }}>
          {t("hero.featured")}
        </Text>
        <ScrollView scrollX className="river" enhanced showScrollbar={false}>
          {recent.slice(0, 12).map((card) => (
            <View
              key={card.id}
              className="river__item"
              onClick={() =>
                Taro.navigateTo({ url: `/packageDetail/pages/card/index?id=${card.id}` })
              }
            >
              <Image
                className="river__img"
                mode="aspectFill"
                src={listThumbUrl(card.cover, 360)}
                lazyLoad
              />
              <Text className="river__name">{card.character_name_cn || card.card_name}</Text>
              <Text className="river__sub">{card.card_name}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

      <View className="search-bar" onClick={goSearch}>
        <Text className="search-bar__icon">⌕</Text>
        <Input
          className="search-bar__input"
          placeholder={t("home.search")}
          placeholderClass="search-placeholder"
          value={q}
          confirmType="search"
          onInput={(e) => setQ(e.detail.value)}
          onConfirm={goSearch}
        />
      </View>

      <View className="disclaimer">{t("home.disclaimer")}</View>

      <Text className="section-title">{t("home.quickNav")}</Text>
      <View className="quick-nav">
        <Text className="quick-nav__item" onClick={() => Taro.switchTab({ url: "/pages/bands/index" })}>
          {t("nav.bands")}
        </Text>
        <Text
          className="quick-nav__item"
          onClick={() => Taro.navigateTo({ url: "/packageMedia/pages/music/index" })}
        >
          {t("nav.music")}
        </Text>
        <Text
          className="quick-nav__item"
          onClick={() => Taro.navigateTo({ url: "/packageMedia/pages/costumes/index" })}
        >
          {t("nav.costumes")}
        </Text>
        <Text className="quick-nav__item" onClick={() => Taro.switchTab({ url: "/pages/events/index" })}>
          {t("nav.events")}
        </Text>
      </View>

      {pulse.length > 0 ? (
        <>
          <View className="section-head">
            <Text className="section-title">{t("home.pulse")}</Text>
            <Text className="section-more" onClick={() => Taro.switchTab({ url: "/pages/events/index" })}>
              {t("nav.events")} ›
            </Text>
          </View>
          {pulse.map(({ event, sk, status }) => (
            <View
              key={event.id}
              className="event-card"
              onClick={() =>
                Taro.navigateTo({
                  url: `/packageDetail/pages/event-detail/index?id=${event.id}&server=cn`,
                })
              }
            >
              {event.banner ? (
                <Image
                  className="event-card__banner"
                  mode="aspectFill"
                  src={listThumbUrl(event.banner, 560)}
                  lazyLoad
                />
              ) : (
                <View className="event-card__banner" />
              )}
              <View className="event-card__body">
                <Text className="event-card__name">{eventDisplayName(event, locale)}</Text>
                <Text className="event-card__meta">{sk.startAt.slice(0, 10)}</Text>
                <Text className={`badge badge--${status}`}>{t(`events.${status}`)}</Text>
              </View>
            </View>
          ))}
        </>
      ) : null}

      <View className="section-head">
        <View>
          <Text className="page-eyebrow">{t("home.bands")}</Text>
          <Text className="section-title">{t("home.sectionTitle")}</Text>
          <Text className="page-sub" style={{ marginBottom: 0 }}>
            {t("home.sectionTagline")}
          </Text>
        </View>
        <Text className="section-more" onClick={() => Taro.switchTab({ url: "/pages/bands/index" })}>
          {t("home.bandsAll")}
        </Text>
      </View>
      {mainBands.map(renderBand)}

      {otherBands.length > 0 ? (
        <>
          <Text className="section-title">{t("home.other")}</Text>
          {otherBands.map(renderBand)}
        </>
      ) : null}

      <View className="section-head">
        <Text className="section-title">{t("home.hot")}</Text>
      </View>
      <View className="grid-2">
        {hotChars.map((ch) => {
          const band = bands.find((b) => b.folder === ch.band_folder);
          return (
            <View
              key={ch.id}
              className="card-tile"
              onClick={() =>
                Taro.navigateTo({ url: `/packageDetail/pages/character/index?id=${ch.id}` })
              }
            >
              <View className="card-tile__accent" style={{ background: band?.primary || "#ff5a7a" }} />
              <Image
                className="card-tile__img card-tile__img--portrait"
                mode="aspectFill"
                src={listThumbUrl(ch.portrait || ch.standing, 400)}
                lazyLoad
              />
              <View className="card-tile__meta">
                <Text className="card-tile__title">{ch.name_cn}</Text>
                <Text className="card-tile__sub">{ch.band}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View className="section-head">
        <Text className="section-title">{t("home.recent")}</Text>
      </View>
      <View className="grid-2">
        {recent.map((card) => (
          <View
            key={card.id}
            className="card-tile"
            onClick={() =>
              Taro.navigateTo({ url: `/packageDetail/pages/card/index?id=${card.id}` })
            }
          >
            <Image
              className="card-tile__img card-tile__img--card"
              mode="aspectFill"
              src={listThumbUrl(card.cover, 480)}
              lazyLoad
            />
            <View className="card-tile__meta">
              <Text className="card-tile__title">{card.card_name}</Text>
              <Text className="card-tile__sub">{card.character_name_cn}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
