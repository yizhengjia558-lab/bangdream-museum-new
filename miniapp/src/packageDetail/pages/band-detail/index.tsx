import { useEffect, useState } from "react";
import { View, Text, Image } from "@tarojs/components";
import Taro, { useRouter, useLoad } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { getBandBySlug, getCharactersByBandFolder } from "../../../lib/catalog-light";
import { bandLogoUrl, listThumbUrl } from "../../../lib/assets";
import { usePrefs } from "../../../lib/prefs";
import type { Band, Character } from "../../../lib/types";
import "./index.scss";

export default function BandDetailPage() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const [band, setBand] = useState<Band | null>(null);
  const [members, setMembers] = useState<Character[]>([]);

  useLoad(() => {
    const slug = String(router.params.slug || "");
    const found = getBandBySlug(slug);
    setBand(found || null);
    if (found) {
      Taro.setNavigationBarTitle({ title: found.name });
      setMembers(getCharactersByBandFolder(found.folder));
    }
  });

  useEffect(() => {
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  }, [theme]);

  if (!band) {
    return (
      <View className={pageClass(theme)}>
        <Text className="empty">未找到乐队</Text>
        <AppTabBar />
      </View>
    );
  }

  return (
    <View className={pageClass(theme)}>
      <View className="band-hero glass-panel" style={{ borderColor: band.primary }}>
        <View className="band-hero__bar" style={{ background: band.primary }} />
        {band.bestdoriLogoId ? (
          <Image
            className="band-hero__logo"
            mode="aspectFit"
            src={bandLogoUrl(band.bestdoriLogoId)}
          />
        ) : (
          <Text className="page-title">{band.name}</Text>
        )}
        <Text className="band-hero__tagline">{band.tagline}</Text>
        <Text className="band-hero__desc">{band.description}</Text>
        <View className="band-hero__links">
          <Text
            className="band-hero__link"
            onClick={() =>
              Taro.navigateTo({ url: `/packageMedia/pages/music/index?band=${band.slug}` })
            }
          >
            {t("band.music")} ›
          </Text>
          <Text
            className="band-hero__link"
            onClick={() =>
              Taro.navigateTo({ url: `/packageMedia/pages/costumes/index?band=${band.slug}` })
            }
          >
            {t("band.costumes")} ›
          </Text>
        </View>
      </View>

      <View className="section-head">
        <Text className="section-title">{t("common.members")}</Text>
        <Text className="section-more">{members.length}</Text>
      </View>
      <View className="grid-2">
        {members.map((ch) => (
          <View
            key={ch.id}
            className="card-tile"
            onClick={() =>
              Taro.navigateTo({ url: `/packageDetail/pages/character/index?id=${ch.id}` })
            }
          >
            <View className="card-tile__accent" style={{ background: band.primary }} />
            <Image
              className="card-tile__img card-tile__img--portrait"
              mode="aspectFill"
              src={listThumbUrl(ch.portrait || ch.standing, 400)}
              lazyLoad
            />
            <View className="card-tile__meta">
              <Text className="card-tile__title">{ch.name_cn}</Text>
              <Text className="card-tile__sub">{ch.name_jp}</Text>
            </View>
          </View>
        ))}
      </View>
      <AppTabBar />
    </View>
  );
}
