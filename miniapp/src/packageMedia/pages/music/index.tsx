import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Image, Input, Button, Slider } from "@tarojs/components";
import Taro, { useDidShow, useLoad, useRouter, useUnload } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { PrefsBar } from "../../../components/PrefsBar";
import { bands } from "../../../lib/catalog-light";
import { listThumbUrl } from "../../../lib/assets";
import {
  collectSongYears,
  filterSongsByExpert,
  formatSongTime,
  songAudioUrl,
  songJacketUrl,
  songTitle,
  songYear,
  sortSongs,
  type ExpertFilter,
  type Song,
  type SongSort,
} from "../../../lib/media-assets";
import { isSongFavorite, toggleSongFavorite } from "../../../lib/song-favorites";
import { usePrefs } from "../../../lib/prefs";
import songsJson from "../../data/songs.json";
import "./index.scss";

const songs = (songsJson as { songs: Song[] }).songs;
const PAGE_SIZE = 60;

export default function MusicPage() {
  const { t, theme, locale } = usePrefs();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [band, setBand] = useState("all");
  const [tag, setTag] = useState("all");
  const [year, setYear] = useState<number | null>(null);
  const [expert, setExpert] = useState<ExpertFilter>("all");
  const [sort, setSort] = useState<SongSort>("newest");
  const [favOnly, setFavOnly] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [tick, setTick] = useState(0);
  const audioRef = useRef<Taro.InnerAudioContext | null>(null);
  const queueRef = useRef<Song[]>([]);
  const seekingRef = useRef(false);

  useDidShow(() => {
    Taro.setNavigationBarTitle({ title: t("music.title") });
    Taro.setNavigationBarColor({
      frontColor: theme === "dark" ? "#ffffff" : "#000000",
      backgroundColor: theme === "dark" ? "#14101c" : "#fff7fb",
    });
  });

  useLoad(() => {
    const params = router.params || {};
    if (params.band) setBand(String(params.band));
    if (params.tag) setTag(String(params.tag));
    if (params.fav === "1" || params.fav === "true") setFavOnly(true);
    if (params.sort) setSort(String(params.sort) as SongSort);
    if (params.expert) setExpert(String(params.expert) as ExpertFilter);
    if (params.year) {
      const y = Number(params.year);
      if (Number.isFinite(y)) {
        setYear(y);
        setAdvanced(true);
      }
    }
    if (params.q) setQ(decodeURIComponent(String(params.q)));
  });

  useUnload(() => {
    audioRef.current?.stop();
    audioRef.current?.destroy();
    audioRef.current = null;
  });

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = songs.filter((song) => {
      if (band !== "all" && song.band_slug !== band) return false;
      if (tag !== "all" && song.tag !== tag) return false;
      if (year != null && songYear(song) !== year) return false;
      if (favOnly && !isSongFavorite(song.id)) return false;
      if (!query) return true;
      const title = songTitle(song, locale).toLowerCase();
      return (
        title.includes(query) ||
        song.title_jp.toLowerCase().includes(query) ||
        song.composer_jp.toLowerCase().includes(query) ||
        song.composer_cn.toLowerCase().includes(query)
      );
    });
    list = filterSongsByExpert(list, expert);
    return sortSongs(list, sort, locale);
  }, [q, band, tag, year, expert, sort, favOnly, locale, tick]);

  queueRef.current = filtered;

  const years = useMemo(() => {
    const scoped = band === "all" ? songs : songs.filter((s) => s.band_slug === band);
    return collectSongYears(scoped);
  }, [band]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [q, band, tag, year, expert, sort, favOnly]);

  useEffect(() => {
    if (year != null && !years.includes(year)) setYear(null);
  }, [years, year]);

  const playingSong = useMemo(
    () => (playingId == null ? null : songs.find((s) => s.id === playingId) || null),
    [playingId]
  );

  function ensureAudio() {
    if (!audioRef.current) {
      const ctx = Taro.createInnerAudioContext();
      ctx.obeyMuteSwitch = false;
      ctx.onPlay(() => setPaused(false));
      ctx.onPause(() => setPaused(true));
      ctx.onStop(() => {
        setPaused(true);
        setCurrent(0);
      });
      ctx.onEnded(() => playRelative(1));
      ctx.onTimeUpdate(() => {
        if (seekingRef.current) return;
        setCurrent(ctx.currentTime || 0);
        if (ctx.duration) setDuration(ctx.duration);
      });
      ctx.onError(() => {
        setPlayingId(null);
        setPaused(true);
        Taro.showToast({ title: t("music.playFail"), icon: "none" });
      });
      audioRef.current = ctx;
    }
    return audioRef.current;
  }

  function startSong(song: Song) {
    const audio = ensureAudio();
    audio.stop();
    audio.src = songAudioUrl(song);
    audio.play();
    setPlayingId(song.id);
    setPaused(false);
    setCurrent(0);
    setDuration(song.length || 0);
  }

  function playSong(song: Song) {
    if (playingId === song.id) {
      const audio = ensureAudio();
      if (paused) {
        audio.play();
        setPaused(false);
      } else {
        audio.pause();
        setPaused(true);
      }
      return;
    }
    startSong(song);
  }

  function playRelative(delta: number) {
    const queue = queueRef.current;
    if (!queue.length) {
      setPlayingId(null);
      setPaused(true);
      return;
    }
    const idx = queue.findIndex((s) => s.id === playingId);
    const next = queue[(idx < 0 ? 0 : idx) + delta];
    if (!next) {
      setPlayingId(null);
      setPaused(true);
      return;
    }
    startSong(next);
  }

  function onToggleFav(e: { stopPropagation?: () => void }, song: Song) {
    e.stopPropagation?.();
    const result = toggleSongFavorite(song.id, {
      title: songTitle(song, locale),
      band_slug: song.band_slug,
      jacket: songJacketUrl(song),
      length: song.length,
    });
    setTick((n) => n + 1);
    Taro.showToast({ title: result.liked ? t("music.faved") : t("music.unfaved"), icon: "none" });
  }

  function onSeek(value: number) {
    seekingRef.current = true;
    setCurrent(value);
  }

  function onSeekEnd(value: number) {
    const audio = ensureAudio();
    audio.seek(value);
    setCurrent(value);
    seekingRef.current = false;
  }

  const shown = filtered.slice(0, visible);
  const hasMore = filtered.length > visible;
  const filtersActive = year != null || expert !== "all" || sort !== "newest";

  return (
    <View className={pageClass(theme, playingSong ? "page--with-dock" : "")}>
      <PrefsBar />
      <Text className="page-eyebrow">MUSIC</Text>
      <Text className="page-title">{t("music.title")}</Text>
      <Text className="page-sub">{t("music.sub")}</Text>

      <View className="search-bar">
        <Text className="search-bar__icon">⌕</Text>
        <Input
          className="search-bar__input"
          value={q}
          placeholder={t("music.search")}
          placeholderClass="search-placeholder"
          onInput={(e) => setQ(e.detail.value)}
        />
      </View>

      <View className="chip-row">
        <Text className={`chip ${band === "all" ? "chip--active" : ""}`} onClick={() => setBand("all")}>
          {t("music.allBands")}
        </Text>
        {bands.map((b) => (
          <Text
            key={b.slug}
            className={`chip ${band === b.slug ? "chip--active" : ""}`}
            onClick={() => setBand(b.slug)}
          >
            {b.name}
          </Text>
        ))}
      </View>

      <View className="chip-row">
        {[
          ["all", t("music.allTags")],
          ["normal", "Original"],
          ["anime", "Anime"],
          ["tie_up", "Tie-up"],
        ].map(([k, label]) => (
          <Text key={k} className={`chip ${tag === k ? "chip--active" : ""}`} onClick={() => setTag(k)}>
            {label}
          </Text>
        ))}
        <Text className={`chip ${favOnly ? "chip--active" : ""}`} onClick={() => setFavOnly((v) => !v)}>
          {t("music.favOnly")}
        </Text>
        <Text
          className={`chip ${advanced || filtersActive ? "chip--active" : ""}`}
          onClick={() => setAdvanced((v) => !v)}
        >
          {t("music.moreFilters")}
        </Text>
      </View>

      {advanced || filtersActive ? (
        <>
          <Text className="filter-label">{t("music.sort")}</Text>
          <View className="chip-row">
            {(
              [
                ["newest", t("music.sortNewest")],
                ["oldest", t("music.sortOldest")],
                ["title", t("music.sortTitle")],
                ["bpm", t("music.sortBpm")],
                ["length", t("music.sortLength")],
                ["composer", t("music.sortComposer")],
              ] as [SongSort, string][]
            ).map(([k, label]) => (
              <Text key={k} className={`chip ${sort === k ? "chip--active" : ""}`} onClick={() => setSort(k)}>
                {label}
              </Text>
            ))}
          </View>

          <Text className="filter-label">{t("music.year")}</Text>
          <View className="chip-row">
            <Text className={`chip ${year == null ? "chip--active" : ""}`} onClick={() => setYear(null)}>
              {t("music.allYears")}
            </Text>
            {years.map((y) => (
              <Text
                key={y}
                className={`chip ${year === y ? "chip--active" : ""}`}
                onClick={() => setYear(year === y ? null : y)}
              >
                {y}
              </Text>
            ))}
          </View>

          <Text className="filter-label">{t("music.expert")}</Text>
          <View className="chip-row">
            {(
              [
                ["all", t("music.expertAll")],
                ["le20", t("music.expertLe20")],
                ["21to25", t("music.expert21to25")],
                ["ge26", t("music.expertGe26")],
              ] as [ExpertFilter, string][]
            ).map(([k, label]) => (
              <Text
                key={k}
                className={`chip ${expert === k ? "chip--active" : ""}`}
                onClick={() => setExpert(k)}
              >
                {label}
              </Text>
            ))}
          </View>
        </>
      ) : null}

      <Text className="section-more" style={{ marginBottom: "12px" }}>
        {Math.min(shown.length, filtered.length)} / {filtered.length}
      </Text>

      {filtered.length === 0 ? (
        <Text className="empty">{t("music.empty")}</Text>
      ) : (
        shown.map((song) => {
          const jacket = songJacketUrl(song);
          const liked = isSongFavorite(song.id);
          const playing = playingId === song.id && !paused;
          return (
            <View key={song.id} className="song-row" onClick={() => playSong(song)}>
              <Image
                className="song-row__jacket"
                mode="aspectFill"
                src={listThumbUrl(jacket, 240)}
                lazyLoad
              />
              <View className="song-row__body">
                <Text className="song-row__title">{songTitle(song, locale)}</Text>
                <Text className="song-row__meta">
                  {song.band_slug || "—"} · {formatSongTime(song.length)}
                  {song.bpm ? ` · ${song.bpm} BPM` : ""}
                  {song.expert != null ? ` · Ex ${song.expert}` : ""}
                  {songYear(song) ? ` · ${songYear(song)}` : ""}
                </Text>
              </View>
              <Text
                className={`song-row__fav ${liked ? "song-row__fav--on" : ""}`}
                onClick={(e) => onToggleFav(e, song)}
              >
                {liked ? "♥" : "♡"}
              </Text>
              <Button
                className={`btn ${playing ? "" : "btn--ghost"} song-row__play`}
                onClick={(e) => {
                  e.stopPropagation?.();
                  playSong(song);
                }}
              >
                {playing ? t("music.pause") : t("music.play")}
              </Button>
            </View>
          );
        })
      )}

      {hasMore ? (
        <Button className="btn btn--ghost load-more" onClick={() => setVisible((n) => n + PAGE_SIZE)}>
          {t("music.loadMore")}
        </Button>
      ) : null}

      {playingSong ? (
        <View className="mini-dock">
          <Image
            className="mini-dock__jacket"
            mode="aspectFill"
            src={listThumbUrl(songJacketUrl(playingSong), 160)}
          />
          <View className="mini-dock__body">
            <Text className="mini-dock__title">{songTitle(playingSong, locale)}</Text>
            <Slider
              className="mini-dock__slider"
              min={0}
              max={Math.max(duration || playingSong.length || 1, 1)}
              step={1}
              value={current}
              activeColor="#ff5a7a"
              backgroundColor="rgba(255,90,122,0.18)"
              blockSize={14}
              onChanging={(e) => onSeek(Number(e.detail.value))}
              onChange={(e) => onSeekEnd(Number(e.detail.value))}
            />
            <Text className="mini-dock__time">
              {formatSongTime(current)} / {formatSongTime(duration || playingSong.length)}
            </Text>
          </View>
          <View className="mini-dock__controls">
            <Text className="mini-dock__btn" onClick={() => playRelative(-1)}>
              ‹
            </Text>
            <Text className="mini-dock__btn mini-dock__btn--main" onClick={() => playSong(playingSong)}>
              {paused ? "▶" : "❚❚"}
            </Text>
            <Text className="mini-dock__btn" onClick={() => playRelative(1)}>
              ›
            </Text>
          </View>
        </View>
      ) : null}

      <AppTabBar />
    </View>
  );
}
