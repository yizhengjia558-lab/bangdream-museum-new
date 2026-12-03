import { useMemo, useState } from "react";
import { View, Text, Image } from "@tarojs/components";
import Taro, { useDidShow } from "@tarojs/taro";
import { pageClass } from "../../components/AppTabBar";
import { PrefsBar } from "../../components/PrefsBar";
import {
  eventDisplayName,
  eventTypeLabel,
  formatRange,
  listEventsForServer,
} from "../../lib/events";
import { listThumbUrl } from "../../lib/assets";
import { usePrefs } from "../../lib/prefs";
import "./index.scss";

export default function EventsPage() {
  const { t, theme, locale } = usePrefs();
  const [server, setServer] = useState<"cn" | "jp">("cn");
  const list = useMemo(() => listEventsForServer(server), [server]);

  useDidShow(() => {
    Taro.setNavigationBarTitle({ title: t("events.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  return (
    <View className={pageClass(theme)}>
      <PrefsBar />
      <Text className="page-eyebrow">EVENTS</Text>
      <Text className="page-title">{t("events.title")}</Text>
      <Text className="page-sub">{t("events.sub")}</Text>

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

      {list.length === 0 ? (
        <Text className="empty">{t("events.empty")}</Text>
      ) : (
        list.map(({ event, sk, status }) => (
          <View
            key={`${server}-${event.id}`}
            className="event-card"
            onClick={() =>
              Taro.navigateTo({
                url: `/packageDetail/pages/event-detail/index?id=${event.id}&server=${server}`,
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
              <Text className="event-card__meta">
                {eventTypeLabel(event.eventType, locale)} · {formatRange(sk.startAt, sk.endAt)}
              </Text>
              <Text className={`badge badge--${status}`}>{t(`events.${status}`)}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );
}
