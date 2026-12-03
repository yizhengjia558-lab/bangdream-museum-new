import { useEffect, useMemo, useState } from "react";
import { View, Text, Image, Button } from "@tarojs/components";
import Taro, { useLoad, useRouter } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { getCardById } from "../../../lib/catalog-detail";
import { cardCover, live2dViewerUrl, sdCharaUrl } from "../../../lib/assets";
import { isFavoriteId, toggleFavorite } from "../../../lib/favorites";
import { copyText, previewImages, saveImageToAlbum } from "../../../lib/media";
import { usePrefs } from "../../../lib/prefs";
import type { Card } from "../../../lib/types";
import "./index.scss";

export default function CardPage() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const [card, setCard] = useState<Card | null>(null);
  const [trained, setTrained] = useState(true);
  const [liked, setLiked] = useState(false);

  useLoad(() => {
    const id = String(router.params.id || "");
    void getCardById(id).then((found) => {
      setCard(found || null);
      if (found) {
        Taro.setNavigationBarTitle({ title: found.card_name || "卡面" });
        setLiked(isFavoriteId(found.id));
        setTrained(Boolean(found.trained_image));
      }
    });
  });

  useEffect(() => {
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  }, [theme]);

  const hasTrained = Boolean(card?.trained_image);
  const hasUntrained = Boolean(card?.untrained_image);

  const imageSrc = useMemo(() => {
    if (!card) return "";
    if (trained && hasTrained) return card.trained_image;
    if (!trained && hasUntrained) return card.untrained_image;
    return cardCover(card, trained);
  }, [card, trained, hasTrained, hasUntrained]);

  const previewUrls = useMemo(() => {
    if (!card) return [];
    return [card.trained_image, card.untrained_image, card.cover].filter(Boolean);
  }, [card]);

  const sdUrl = useMemo(() => {
    if (!card) return "";
    return sdCharaUrl(card.sd_resource_name, card.character_id);
  }, [card]);

  const l2dUrl = useMemo(() => {
    if (!card) return "";
    return live2dViewerUrl(card.live2d_asset_bundle_name);
  }, [card]);

  function onToggleFav() {
    if (!card) return;
    const cover = cardCover(card, true);
    const result = toggleFavorite(card.id, {
      card_name: card.card_name,
      character_name_cn: card.character_name_cn,
      cover,
    });
    setLiked(result.liked);
    Taro.showToast({ title: result.liked ? t("card.faved") : t("card.fav"), icon: "none" });
  }

  if (!card) {
    return (
      <View className={pageClass(theme)}>
        <Text className="empty">{t("char.loading")}</Text>
        <AppTabBar />
      </View>
    );
  }

  return (
    <View className={pageClass(theme, "card-page")}>
      <View className="card-page__frame" onClick={() => previewImages(previewUrls, imageSrc)}>
        <Image className="card-page__art" mode="widthFix" src={imageSrc} showMenuByLongpress />
        <Text className="card-page__hint">点击全屏预览 · 长按也可收藏图片</Text>
      </View>

      {(hasTrained || hasUntrained) && (
        <View className="chip-row">
          {hasUntrained ? (
            <View
              className={`variant-chip ${!trained ? "variant-chip--active" : ""}`}
              onClick={() => setTrained(false)}
            >
              {card.untrained_image ? (
                <Image className="variant-chip__thumb" mode="aspectFill" src={card.untrained_image} />
              ) : null}
              <Text>{t("card.untrained")}</Text>
            </View>
          ) : null}
          {hasTrained ? (
            <View
              className={`variant-chip ${trained ? "variant-chip--active" : ""}`}
              onClick={() => setTrained(true)}
            >
              {card.trained_image ? (
                <Image className="variant-chip__thumb" mode="aspectFill" src={card.trained_image} />
              ) : null}
              <Text>{t("card.trained")}</Text>
            </View>
          ) : null}
        </View>
      )}

      <View className="card-info glass-panel">
        <View className="card-info__row">
          <Image className="card-info__avatar" mode="aspectFill" src={imageSrc} />
          <View className="card-info__body">
            <Text className="card-info__name">{card.card_name}</Text>
            <Text className="card-info__meta">
              {card.character_name_cn} · {card.band}
            </Text>
            {card.event ? <Text className="card-info__event">{card.event}</Text> : null}
          </View>
        </View>
        <View className="chip-row" style={{ marginBottom: 0, marginTop: "16px" }}>
          {card.stars ? <Text className="chip chip--star">{card.stars} 星</Text> : null}
          {card.attribute ? <Text className="chip">{card.attribute}</Text> : null}
          {card.card_kind && card.card_kind !== "normal" ? (
            <Text className="chip">{card.card_kind}</Text>
          ) : null}
          {card.release_date ? <Text className="chip">{card.release_date}</Text> : null}
        </View>
      </View>

      <View className="card-page__actions">
        <Button className="btn" onClick={() => previewImages(previewUrls, imageSrc)}>
          全屏预览
        </Button>
        <Button className="btn btn--ghost" onClick={() => void saveImageToAlbum(imageSrc, "卡面已保存")}>
          保存卡面
        </Button>
      </View>
      <View className="card-page__actions">
        <Button className={`btn ${liked ? "" : "btn--ghost"}`} onClick={onToggleFav}>
          {liked ? `♥ ${t("card.faved")}` : `♡ ${t("card.fav")}`}
        </Button>
        {card.character_id ? (
          <Button
            className="btn btn--ghost"
            onClick={() =>
              Taro.navigateTo({
                url: `/packageDetail/pages/character/index?id=${card.character_id}`,
              })
            }
          >
            {t("card.member")}
          </Button>
        ) : null}
      </View>

      <Text className="section-title">Q 版小人</Text>
      <View className="side-panel glass-panel">
        {sdUrl ? (
          <>
            <Image
              className="side-panel__sd"
              mode="aspectFit"
              src={sdUrl}
              showMenuByLongpress
              onClick={() => previewImages([sdUrl])}
            />
            <View className="card-page__actions">
              <Button className="btn btn--ghost" onClick={() => previewImages([sdUrl])}>
                全屏预览
              </Button>
              <Button className="btn btn--ghost" onClick={() => void saveImageToAlbum(sdUrl, "Q版已保存")}>
                保存图片
              </Button>
            </View>
          </>
        ) : (
          <Text className="empty__hint">暂无 Q 版资源</Text>
        )}
      </View>

      <Text className="section-title">Live2D</Text>
      <View className="side-panel glass-panel">
        {l2dUrl ? (
          <>
            <Text className="side-panel__tip">
              打开 Bestdori 官方 Live2D 查看器（需配置业务域名或复制链接到浏览器）
            </Text>
            <View className="card-page__actions">
              <Button
                className="btn"
                onClick={() =>
                  Taro.navigateTo({
                    url: `/packageDetail/pages/live2d/index?url=${encodeURIComponent(l2dUrl)}&title=${encodeURIComponent(card.card_name)}`,
                  })
                }
              >
                查看 Live2D
              </Button>
              <Button className="btn btn--ghost" onClick={() => copyText(l2dUrl, "Live2D 链接已复制")}>
                复制链接
              </Button>
            </View>
          </>
        ) : (
          <Text className="empty__hint">暂无 Live2D 资源</Text>
        )}
      </View>

      <AppTabBar />
    </View>
  );
}
