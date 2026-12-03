import { useEffect, useState } from "react";
import { View, Text, Input, Image } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { searchLite, type CardLite } from "../../../lib/catalog-detail";
import { bandLogoUrl, listThumbUrl } from "../../../lib/assets";
import { usePrefs } from "../../../lib/prefs";
import type { Band, Character } from "../../../lib/types";
import "./index.scss";

export default function SearchPage() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const [q, setQ] = useState(decodeURIComponent(String(router.params.q || "")));
  const [bands, setBands] = useState<Band[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [cards, setCards] = useState<CardLite[]>([]);

  useEffect(() => {
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    void searchLite(q).then((res) => {
      if (cancelled) return;
      setBands(res.bands);
      setCharacters(res.characters);
      setCards(res.cards);
    });
    return () => {
      cancelled = true;
    };
  }, [q]);

  return (
    <View className={pageClass(theme)}>
      <View className="search-bar">
        <Text className="search-bar__icon">⌕</Text>
        <Input
          className="search-bar__input"
          focus
          value={q}
          placeholder={t("home.search")}
          placeholderClass="search-placeholder"
          confirmType="search"
          onInput={(e) => setQ(e.detail.value)}
        />
      </View>

      {!q.trim() ? (
        <View className="empty">
          <Text className="empty__title">{t("search.hint")}</Text>
          <Text className="empty__hint">{t("search.try")}</Text>
        </View>
      ) : bands.length + characters.length + cards.length === 0 ? (
        <View className="empty">
          <Text className="empty__title">{t("search.empty")}</Text>
        </View>
      ) : (
        <>
          {bands.length > 0 ? (
            <>
              <Text className="section-title">{t("search.bands")}</Text>
              {bands.map((band) => (
                <View
                  key={band.slug}
                  className="band-row"
                  onClick={() =>
                    Taro.navigateTo({
                      url: `/packageDetail/pages/band-detail/index?slug=${band.slug}`,
                    })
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
                    <Text className="band-row__tag">{band.nameJp}</Text>
                  </View>
                  <Text className="band-row__chev">›</Text>
                </View>
              ))}
            </>
          ) : null}

          {characters.length > 0 ? (
            <>
              <Text className="section-title">{t("search.chars")}</Text>
              <View className="grid-2">
                {characters.map((ch) => (
                  <View
                    key={ch.id}
                    className="card-tile"
                    onClick={() =>
                      Taro.navigateTo({
                        url: `/packageDetail/pages/character/index?id=${ch.id}`,
                      })
                    }
                  >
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
                ))}
              </View>
            </>
          ) : null}

          {cards.length > 0 ? (
            <>
              <Text className="section-title">{t("search.cards")}</Text>
              <View className="grid-2">
                {cards.map((card) => (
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
            </>
          ) : null}
        </>
      )}
      <AppTabBar />
    </View>
  );
}
