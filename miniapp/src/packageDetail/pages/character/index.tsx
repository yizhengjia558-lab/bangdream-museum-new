import { useMemo, useState } from "react";
import { View, Text, Image, Input } from "@tarojs/components";
import Taro, { useLoad, useRouter, useDidShow } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { getCharacter, getBandByFolder } from "../../../lib/catalog-light";
import { getCardsForCharacter } from "../../../lib/catalog-detail";
import { cardCover, listThumbUrl } from "../../../lib/assets";
import { isFavoriteId, toggleFavorite } from "../../../lib/favorites";
import { usePrefs } from "../../../lib/prefs";
import type { Card, Character } from "../../../lib/types";
import "./index.scss";

type StarFilter = "all" | "5" | "4" | "3" | "2" | "1";
type AttrFilter = "all" | "power" | "cool" | "pure" | "happy";
type KindFilter = "all" | "normal" | "limited" | "kirafes" | "birthday" | "collab";

const ATTRS: AttrFilter[] = ["all", "power", "cool", "pure", "happy"];
const KINDS: KindFilter[] = ["all", "normal", "limited", "kirafes", "birthday", "collab"];

export default function CharacterPage() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const [character, setCharacter] = useState<Character | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [accent, setAccent] = useState("#ff5a7a");
  const [q, setQ] = useState("");
  const [star, setStar] = useState<StarFilter>("all");
  const [attr, setAttr] = useState<AttrFilter>("all");
  const [kind, setKind] = useState<KindFilter>("all");
  const [favTick, setFavTick] = useState(0);

  useLoad(() => {
    const id = Number(router.params.id || 0);
    const ch = getCharacter(id);
    setCharacter(ch || null);
    if (ch) {
      Taro.setNavigationBarTitle({ title: ch.name_cn });
      const band = getBandByFolder(ch.band_folder);
      if (band) setAccent(band.primary);
      void getCardsForCharacter(ch.id).then(setCards);
    }
  });

  useDidShow(() => setFavTick((n) => n + 1));

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return cards.filter((card) => {
      if (star !== "all" && String(card.stars || "") !== star) return false;
      if (attr !== "all" && String(card.attribute || "").toLowerCase() !== attr) return false;
      if (kind !== "all" && String(card.card_kind || "normal").toLowerCase() !== kind) return false;
      if (!query) return true;
      const hay = [
        card.card_name,
        card.attribute,
        card.card_kind,
        card.event,
        card.character_name_cn,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }, [cards, q, star, attr, kind, favTick]);

  function onToggleFav(e: { stopPropagation?: () => void }, card: Card) {
    e.stopPropagation?.();
    const cover = cardCover(card, true);
    const result = toggleFavorite(card.id, {
      card_name: card.card_name,
      character_name_cn: card.character_name_cn,
      cover,
    });
    setFavTick((n) => n + 1);
    Taro.showToast({ title: result.liked ? "已收藏" : "已取消", icon: "none" });
  }

  if (!character) {
    return (
      <View className={pageClass(theme)}>
        <Text className="empty">未找到成员</Text>
        <AppTabBar />
      </View>
    );
  }

  return (
    <View className={pageClass(theme)}>
      <View className="char-hero glass-panel">
        <Image
          className="char-hero__img"
          mode="aspectFill"
          src={listThumbUrl(character.portrait || character.standing, 520)}
        />
        <View className="char-hero__info">
          <Text className="char-hero__name" style={{ color: accent }}>
            {character.name_cn}
          </Text>
          <Text className="char-hero__jp">{character.name_jp}</Text>
          <Text className="char-hero__band">{character.band}</Text>
          {(character.cv_cn || character.cv_jp) && (
            <Text className="char-hero__cv">CV {character.cv_cn || character.cv_jp}</Text>
          )}
          <Text className="char-hero__count">{cards.length || character.card_count} 张卡面</Text>
          <Text
            className="char-hero__costume-link"
            onClick={() =>
              Taro.navigateTo({
                url: `/packageMedia/pages/costumes/index?member=${character.id}`,
              })
            }
          >
            {t("band.costumes")} ›
          </Text>
        </View>
      </View>

      <View className="section-head">
        <Text className="section-title">{t("char.cards")}</Text>
        <Text className="section-more">{filtered.length}/{cards.length}</Text>
      </View>

      <View className="search-bar search-bar--compact">
        <Text className="search-bar__icon">⌕</Text>
        <Input
          className="search-bar__input"
          placeholder={t("char.filterQ")}
          placeholderClass="search-placeholder"
          value={q}
          onInput={(e) => setQ(e.detail.value)}
        />
      </View>

      <View className="chip-row">
        {(["all", "5", "4", "3", "2", "1"] as StarFilter[]).map((s) => (
          <Text
            key={s}
            className={`chip ${star === s ? "chip--active" : ""}`}
            onClick={() => setStar(s)}
          >
            {s === "all" ? t("char.filterAll") : `${s}★`}
          </Text>
        ))}
      </View>
      <View className="chip-row">
        {ATTRS.map((a) => (
          <Text
            key={a}
            className={`chip ${attr === a ? "chip--active" : ""}`}
            onClick={() => setAttr(a)}
          >
            {a === "all" ? "属性" : a}
          </Text>
        ))}
      </View>
      <View className="chip-row">
        {KINDS.map((k) => (
          <Text
            key={k}
            className={`chip ${kind === k ? "chip--active" : ""}`}
            onClick={() => setKind(k)}
          >
            {k === "all" ? "种类" : k}
          </Text>
        ))}
      </View>

      {cards.length === 0 ? (
        <Text className="empty">{t("char.loading")}</Text>
      ) : filtered.length === 0 ? (
        <Text className="empty">{t("char.none")}</Text>
      ) : (
        <View className="grid-2">
          {filtered.map((card) => {
            const liked = isFavoriteId(card.id);
            return (
              <View
                key={card.id}
                className="card-tile"
                onClick={() =>
                  Taro.navigateTo({ url: `/packageDetail/pages/card/index?id=${card.id}` })
                }
              >
                <View
                  className={`card-tile__fav ${liked ? "card-tile__fav--on" : ""}`}
                  onClick={(e) => onToggleFav(e, card)}
                >
                  {liked ? "♥" : "♡"}
                </View>
                <Image
                  className="card-tile__img card-tile__img--card"
                  mode="aspectFill"
                  src={listThumbUrl(cardCover(card), 480)}
                  lazyLoad
                />
                <View className="card-tile__meta">
                  <Text className="card-tile__title">{card.card_name}</Text>
                  <Text className="card-tile__sub">
                    {card.stars ? `${card.stars}★` : card.rarity || "—"} · {card.attribute || "—"}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
      <AppTabBar />
    </View>
  );
}
