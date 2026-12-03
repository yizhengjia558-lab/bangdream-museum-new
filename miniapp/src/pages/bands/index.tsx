import { View, Text, Image } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { pageClass } from "../../components/AppTabBar";
import { PrefsBar } from "../../components/PrefsBar";
import { bands } from "../../lib/catalog-light";
import { bandLogoUrl } from "../../lib/assets";
import { usePrefs } from "../../lib/prefs";
import "./index.scss";

export default function BandsPage() {
  const { t, theme } = usePrefs();
  const main = bands.filter((b) => b.group === "main");
  const other = bands.filter((b) => b.group !== "main");

  useDidShow(() => {
    Taro.setNavigationBarTitle({ title: t("bands.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  function openBand(slug: string) {
    Taro.navigateTo({ url: `/packageDetail/pages/band-detail/index?slug=${slug}` });
  }

  function renderBand(band: (typeof bands)[0]) {
    return (
      <View key={band.slug} className="band-row" onClick={() => openBand(band.slug)}>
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
    );
  }

  return (
    <View className={pageClass(theme)}>
      <PrefsBar />
      <Text className="page-eyebrow">BANDS</Text>
      <Text className="page-title">{t("bands.title")}</Text>
      <Text className="page-sub">{t("bands.sub")}</Text>

      <Text className="section-title">{t("bands.main")}</Text>
      {main.map(renderBand)}

      {other.length > 0 ? (
        <>
          <Text className="section-title">{t("bands.other")}</Text>
          {other.map(renderBand)}
        </>
      ) : null}
    </View>
  );
}
