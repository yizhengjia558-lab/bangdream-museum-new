import { useEffect, useMemo, useState } from "react";
import { View, Text, Image, Input, Button, Picker } from "@tarojs/components";
import Taro, { useDidShow, useLoad, useRouter } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { PrefsBar } from "../../../components/PrefsBar";
import { bands, characters } from "../../../lib/catalog-light";
import { listThumbUrl, live2dViewerUrl } from "../../../lib/assets";
import { costumeCover, costumeThumbUrl, type Costume } from "../../../lib/media-assets";
import { usePrefs } from "../../../lib/prefs";
import costumesJson from "../../data/costumes.json";
import "./index.scss";

const costumes = (costumesJson as { costumes: Costume[] }).costumes;
const PAGE_SIZE = 48;

export default function CostumesPage() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [band, setBand] = useState("all");
  const [member, setMember] = useState("all");
  const [stars, setStars] = useState<"all" | "5" | "4" | "3">("all");
  const [visible, setVisible] = useState(PAGE_SIZE);

  useDidShow(() => {
    Taro.setNavigationBarTitle({ title: t("costumes.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  useLoad(() => {
    const params = router.params || {};
    if (params.band) setBand(String(params.band));
    if (params.member || params.character) {
      setMember(String(params.member || params.character));
    }
    if (params.stars) {
      const s = String(params.stars);
      if (s === "5" || s === "4" || s === "3") setStars(s);
    }
    if (params.q) setQ(decodeURIComponent(String(params.q)));
  });

  const memberOptions = useMemo(() => {
    if (band === "all") return characters;
    const folder = bands.find((b) => b.slug === band)?.folder;
    return characters.filter((c) => c.band_folder === folder);
  }, [band]);

  const memberPickerLabels = useMemo(
    () => [t("costumes.allMembers"), ...memberOptions.map((c) => c.name_cn)],
    [memberOptions, t]
  );

  const memberPickerIndex = useMemo(() => {
    if (member === "all") return 0;
    const idx = memberOptions.findIndex((c) => String(c.id) === member);
    return idx >= 0 ? idx + 1 : 0;
  }, [member, memberOptions]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return costumes.filter((c) => {
      if (band !== "all") {
        const folder = bands.find((b) => b.slug === band)?.folder;
        if (folder && c.band_folder !== folder) return false;
      }
      if (member !== "all" && String(c.character_id) !== member) return false;
      if (stars !== "all" && Number(c.stars) !== Number(stars)) return false;
      if (!query) return true;
      const hay = [
        c.card_name,
        c.character_name_cn,
        c.character_name_jp,
        c.band,
        c.event,
        c.live2d_asset_bundle_name,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(query);
    });
  }, [q, band, member, stars]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [q, band, member, stars]);

  useEffect(() => {
    if (member === "all") return;
    if (!memberOptions.some((c) => String(c.id) === member)) setMember("all");
  }, [memberOptions, member]);

  const shown = filtered.slice(0, visible);
  const hasMore = filtered.length > visible;

  function openLive2D(e: { stopPropagation?: () => void }, c: Costume) {
    e.stopPropagation?.();
    const url = live2dViewerUrl(c.live2d_asset_bundle_name);
    if (!url) {
      Taro.showToast({ title: t("costumes.noLive2d"), icon: "none" });
      return;
    }
    Taro.navigateTo({
      url: `/packageDetail/pages/live2d/index?url=${encodeURIComponent(url)}&title=${encodeURIComponent(c.card_name)}`,
    });
  }

  return (
    <View className={pageClass(theme)}>
      <PrefsBar />
      <Text className="page-eyebrow">COSTUMES</Text>
      <Text className="page-title">{t("costumes.title")}</Text>
      <Text className="page-sub">{t("costumes.sub")}</Text>

      <View className="search-bar">
        <Text className="search-bar__icon">⌕</Text>
        <Input
          className="search-bar__input"
          value={q}
          placeholder={t("costumes.search")}
          placeholderClass="search-placeholder"
          onInput={(e) => setQ(e.detail.value)}
        />
      </View>

      <View className="chip-row">
        <Text
          className={`chip ${band === "all" ? "chip--active" : ""}`}
          onClick={() => {
            setBand("all");
            setMember("all");
          }}
        >
          {t("costumes.allBands")}
        </Text>
        {bands.map((b) => (
          <Text
            key={b.slug}
            className={`chip ${band === b.slug ? "chip--active" : ""}`}
            onClick={() => {
              setBand(b.slug);
              setMember("all");
            }}
          >
            {b.name}
          </Text>
        ))}
      </View>

      <View className="chip-row costume-toolbar">
        <Picker
          mode="selector"
          range={memberPickerLabels}
          value={memberPickerIndex}
          onChange={(e) => {
            const idx = Number(e.detail.value);
            if (idx <= 0) setMember("all");
            else setMember(String(memberOptions[idx - 1]?.id || "all"));
          }}
        >
          <View className="picker-chip">
            <Text className="picker-chip__label">{t("costumes.member")}</Text>
            <Text className="picker-chip__value">{memberPickerLabels[memberPickerIndex]}</Text>
          </View>
        </Picker>
        {(
          [
            ["all", t("costumes.allStars")],
            ["5", "5★"],
            ["4", "4★"],
            ["3", "3★"],
          ] as const
        ).map(([k, label]) => (
          <Text
            key={k}
            className={`chip ${stars === k ? "chip--active" : ""}`}
            onClick={() => setStars(k)}
          >
            {label}
          </Text>
        ))}
      </View>

      <Text className="section-more" style={{ marginBottom: "12px" }}>
        {Math.min(shown.length, filtered.length)} / {filtered.length}
      </Text>

      {filtered.length === 0 ? (
        <Text className="empty">{t("costumes.empty")}</Text>
      ) : (
        <View className="grid-2">
          {shown.map((c) => {
            const thumb = costumeThumbUrl(c) || costumeCover(c);
            const hasL2d = Boolean(c.live2d_asset_bundle_name);
            return (
              <View
                key={c.costume_id}
                className="card-tile costume-tile"
                onClick={() =>
                  Taro.navigateTo({ url: `/packageDetail/pages/card/index?id=${c.id}` })
                }
              >
                <Image
                  className="card-tile__img card-tile__img--portrait"
                  mode="aspectFit"
                  src={listThumbUrl(thumb, 420)}
                  lazyLoad
                />
                {hasL2d ? (
                  <Text
                    className="costume-tile__l2d"
                    onClick={(e) => openLive2D(e, c)}
                  >
                    Live2D
                  </Text>
                ) : null}
                <View className="card-tile__meta">
                  <Text className="card-tile__title">{c.card_name}</Text>
                  <Text className="card-tile__sub">
                    {c.character_name_cn}
                    {c.stars ? ` · ${c.stars}★` : ""}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}

      {hasMore ? (
        <Button className="btn btn--ghost load-more" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
          {t("costumes.loadMore")}
        </Button>
      ) : null}
      <AppTabBar />
    </View>
  );
}
