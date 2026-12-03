import { useEffect, useState } from "react";
import { View, Text, Image, Button } from "@tarojs/components";
import Taro, { useLoad, useRouter } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { getCharacter } from "../../../lib/catalog-light";
import { getCardById, getCardsForCharacter } from "../../../lib/catalog-detail";
import { cardCover, listThumbUrl, resolveAssetUrl } from "../../../lib/assets";
import {
  eventDisplayName,
  eventTypeLabel,
  formatRange,
  getEventById,
  statusOf,
  type MuseumEvent,
} from "../../../lib/events";
import { previewImages, saveImageToAlbum } from "../../../lib/media";
import { usePrefs } from "../../../lib/prefs";
import type { Card } from "../../../lib/types";
import "./index.scss";

type BonusMember = {
  characterId: number;
  percent: number;
  name: string;
  cover: string;
  cardId?: string;
};

export default function EventDetailPage() {
  const { t, theme, locale } = usePrefs();
  const router = useRouter();
  const [event, setEvent] = useState<MuseumEvent | null>(null);
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const [rewards, setRewards] = useState<Card[]>([]);
  const [bonusMembers, setBonusMembers] = useState<BonusMember[]>([]);

  useLoad(() => {
    const id = router.params.id || "";
    const s = router.params.server === "jp" ? "jp" : "cn";
    setServer(s);
    const found = getEventById(id);
    setEvent(found || null);
    if (found) {
      Taro.setNavigationBarTitle({ title: eventDisplayName(found, locale) });
      void (async () => {
        const rewardList = (
          await Promise.all(found.rewardCards.map((cid) => getCardById(String(cid))))
        ).filter(Boolean) as Card[];
        setRewards(rewardList);

        const byCharReward = new Map<number, Card>();
        for (const card of rewardList) {
          if (card.character_id == null) continue;
          if (!byCharReward.has(card.character_id)) byCharReward.set(card.character_id, card);
        }

        const members: BonusMember[] = [];
        for (const c of found.characters) {
          const ch = getCharacter(c.characterId);
          let cover = "";
          let cardId: string | undefined;
          const rewardCard = byCharReward.get(c.characterId);
          if (rewardCard) {
            cover = cardCover(rewardCard);
            cardId = rewardCard.id;
          } else {
            const charCards = await getCardsForCharacter(c.characterId);
            const sorted = [...charCards].sort((a, b) =>
              String(b.release_date || "").localeCompare(String(a.release_date || ""))
            );
            const pick =
              sorted.find((x) => x.stars && x.stars >= 4) ||
              sorted[0] ||
              null;
            if (pick) {
              cover = cardCover(pick);
              cardId = pick.id;
            }
          }
          if (!cover && ch) cover = resolveAssetUrl(ch.portrait || ch.standing);
          members.push({
            characterId: c.characterId,
            percent: c.percent,
            name: ch?.name_cn || `成员 ${c.characterId}`,
            cover,
            cardId,
          });
        }
        setBonusMembers(members);
      })();
    }
  });

  useEffect(() => {
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  }, [theme]);

  if (!event) {
    return (
      <View className={pageClass(theme)}>
        <Text className="empty">{t("events.empty")}</Text>
        <AppTabBar />
      </View>
    );
  }

  const sk = event.schedules[server] || event.schedules.cn || event.schedules.jp;
  const status = sk ? statusOf(sk.startAt, sk.endAt) : "ended";

  return (
    <View className={pageClass(theme)}>
      {event.banner ? (
        <View>
          <Image
            className="event-detail__banner"
            mode="widthFix"
            src={event.banner}
            showMenuByLongpress
            onClick={() => previewImages([event.banner])}
          />
          <Button
            className="btn btn--ghost"
            style={{ marginBottom: "16px" }}
            onClick={() => void saveImageToAlbum(event.banner, "活动图已保存")}
          >
            保存活动图
          </Button>
        </View>
      ) : null}

      <Text className="page-eyebrow">EVENT</Text>
      <Text className="page-title">{eventDisplayName(event, locale)}</Text>
      <Text className="page-sub">
        {eventTypeLabel(event.eventType, locale)} ·{" "}
        {t("events.storyMusic", { s: event.storyCount, m: event.musicCount })}
      </Text>

      <View className="chip-row">
        <Text
          className={`chip ${server === "cn" ? "chip--active" : ""}`}
          onClick={() => setServer("cn")}
        >
          {t("events.cn")}
        </Text>
        <Text
          className={`chip ${server === "jp" ? "chip--active" : ""}`}
          onClick={() => setServer("jp")}
        >
          {t("events.jp")}
        </Text>
      </View>

      <View className="glass-panel">
        {sk ? (
          <>
            <Text className="event-detail__line">
              {t("events.starts")}: {sk.startAt.slice(0, 16).replace("T", " ")}
            </Text>
            <Text className="event-detail__line">
              {t("events.ends")}: {sk.endAt.slice(0, 16).replace("T", " ")}
            </Text>
            <Text className="event-detail__line">{formatRange(sk.startAt, sk.endAt)}</Text>
            <Text className={`badge badge--${status}`}>{t(`events.${status}`)}</Text>
          </>
        ) : (
          <Text className="event-detail__line">{t("events.noSchedule")}</Text>
        )}
      </View>

      <Text className="section-title">{t("events.bonusMembers")}</Text>
      <View className="grid-2">
        {bonusMembers.map((m) => (
          <View
            key={m.characterId}
            className="card-tile"
            onClick={() => {
              if (m.cardId) {
                Taro.navigateTo({ url: `/packageDetail/pages/card/index?id=${m.cardId}` });
              } else {
                Taro.navigateTo({
                  url: `/packageDetail/pages/character/index?id=${m.characterId}`,
                });
              }
            }}
          >
            <Image
              className="card-tile__img card-tile__img--card"
              mode="aspectFill"
              src={listThumbUrl(m.cover, 480)}
              lazyLoad
              showMenuByLongpress
            />
            <View className="card-tile__meta">
              <Text className="card-tile__title">{m.name}</Text>
              <Text className="card-tile__sub">+{m.percent}%</Text>
            </View>
          </View>
        ))}
      </View>

      <Text className="section-title">{t("events.bonusAttrs")}</Text>
      <View className="chip-row">
        {event.attributes.length === 0 ? (
          <Text className="page-sub">—</Text>
        ) : (
          event.attributes.map((a) => (
            <Text key={a.attribute} className="chip">
              {a.attribute} +{a.percent}%
            </Text>
          ))
        )}
      </View>

      <Text className="section-title">{t("events.rewards")}</Text>
      {rewards.length === 0 ? (
        <Text className="empty">暂无奖励卡</Text>
      ) : (
        <View className="grid-2">
          {rewards.map((card) => (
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
                src={listThumbUrl(cardCover(card), 480)}
                lazyLoad
                showMenuByLongpress
              />
              <View className="card-tile__meta">
                <Text className="card-tile__title">{card.card_name}</Text>
                <Text className="card-tile__sub">
                  {card.stars ? `${card.stars}★` : ""} {card.character_name_cn}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      <AppTabBar />
    </View>
  );
}
