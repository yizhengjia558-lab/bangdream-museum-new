import { useState } from "react";
import { View, Text, Image, Button } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { pageClass } from "../../components/AppTabBar";
import { PrefsBar } from "../../components/PrefsBar";
import { listThumbUrl } from "../../lib/assets";
import { loadFavoriteMetas, type FavoriteMeta } from "../../lib/favorites";
import { formatSongTime } from "../../lib/media-assets";
import {
  loadSongFavoriteMetas,
  toggleSongFavorite,
  type SongFavoriteMeta,
} from "../../lib/song-favorites";
import { usePrefs } from "../../lib/prefs";
import "./index.scss";

type Tab = "cards" | "songs";

export default function FavoritesPage() {
  const { t, theme } = usePrefs();
  const [tab, setTab] = useState<Tab>("cards");
  const [cards, setCards] = useState<FavoriteMeta[]>([]);
  const [songs, setSongs] = useState<SongFavoriteMeta[]>([]);

  useDidShow(() => {
    setCards(loadFavoriteMetas());
    setSongs(loadSongFavoriteMetas());
    Taro.setNavigationBarTitle({ title: t("fav.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  function removeSong(id: number) {
    toggleSongFavorite(id);
    setSongs(loadSongFavoriteMetas());
  }

  return (
    <View className={pageClass(theme)}>
      <PrefsBar />
      <Text className="page-eyebrow">FAVORITES</Text>
      <Text className="page-title">{t("fav.title")}</Text>
      <Text className="page-sub">
        {tab === "cards"
          ? t("fav.sub", { n: cards.length })
          : t("fav.subSongs", { n: songs.length })}
      </Text>

      <View className="chip-row" style={{ marginBottom: "16px" }}>
        <Text className={`chip ${tab === "cards" ? "chip--active" : ""}`} onClick={() => setTab("cards")}>
          {t("fav.tabCards")} ({cards.length})
        </Text>
        <Text className={`chip ${tab === "songs" ? "chip--active" : ""}`} onClick={() => setTab("songs")}>
          {t("fav.tabSongs")} ({songs.length})
        </Text>
      </View>

      {tab === "cards" ? (
        cards.length === 0 ? (
          <View className="empty empty--panel">
            <Text className="empty__title">{t("fav.empty")}</Text>
            <Text className="empty__hint">{t("fav.hint")}</Text>
            <Button className="btn" onClick={() => Taro.switchTab({ url: "/pages/index/index" })}>
              {t("fav.goHome")}
            </Button>
          </View>
        ) : (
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
        )
      ) : songs.length === 0 ? (
        <View className="empty empty--panel">
          <Text className="empty__title">{t("fav.emptySongs")}</Text>
          <Text className="empty__hint">{t("fav.hintSongs")}</Text>
          <Button
            className="btn"
            onClick={() => Taro.navigateTo({ url: "/packageMedia/pages/music/index?fav=1" })}
          >
            {t("fav.goMusic")}
          </Button>
        </View>
      ) : (
        <>
          {songs.map((song) => (
            <View
              key={song.id}
              className="fav-song"
              onClick={() =>
                Taro.navigateTo({
                  url: `/packageMedia/pages/music/index?fav=1&q=${encodeURIComponent(song.title)}`,
                })
              }
            >
              <Image
                className="fav-song__jacket"
                mode="aspectFill"
                src={listThumbUrl(song.jacket, 200)}
                lazyLoad
              />
              <View className="fav-song__body">
                <Text className="fav-song__title">{song.title}</Text>
                <Text className="fav-song__meta">
                  {song.band_slug || "—"} · {formatSongTime(song.length)}
                </Text>
              </View>
              <Text
                className="fav-song__remove"
                onClick={(e) => {
                  e.stopPropagation?.();
                  removeSong(song.id);
                }}
              >
                ♥
              </Text>
            </View>
          ))}
          <Button
            className="btn btn--ghost"
            style={{ marginTop: "12px" }}
            onClick={() => Taro.navigateTo({ url: "/packageMedia/pages/music/index?fav=1" })}
          >
            {t("fav.openMusicFav")}
          </Button>
        </>
      )}
    </View>
  );
}
