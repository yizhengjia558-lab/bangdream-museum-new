import Taro from "@tarojs/taro";

const KEY = "bd_mp_song_favorites_v1";
const META_KEY = "bd_mp_song_favorite_meta_v1";

export type SongFavoriteMeta = {
  id: number;
  title: string;
  band_slug: string;
  jacket: string;
  length: number | null;
};

export function loadSongFavoriteIds(): number[] {
  try {
    const raw = Taro.getStorageSync(KEY);
    if (Array.isArray(raw)) return raw.map(Number).filter((n) => Number.isFinite(n));
  } catch {
    /* ignore */
  }
  return [];
}

export function loadSongFavoriteMetas(): SongFavoriteMeta[] {
  try {
    const raw = Taro.getStorageSync(META_KEY);
    if (Array.isArray(raw)) return raw as SongFavoriteMeta[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveIds(ids: number[]) {
  Taro.setStorageSync(KEY, ids);
}

function saveMetas(metas: SongFavoriteMeta[]) {
  Taro.setStorageSync(META_KEY, metas);
}

export function toggleSongFavorite(
  id: number,
  meta?: Omit<SongFavoriteMeta, "id">
): { ids: number[]; liked: boolean } {
  const cur = loadSongFavoriteIds();
  const metas = loadSongFavoriteMetas();
  if (cur.includes(id)) {
    const ids = cur.filter((x) => x !== id);
    saveIds(ids);
    saveMetas(metas.filter((m) => m.id !== id));
    return { ids, liked: false };
  }
  const ids = [id, ...cur];
  saveIds(ids);
  if (meta) {
    saveMetas([{ id, ...meta }, ...metas.filter((m) => m.id !== id)]);
  }
  return { ids, liked: true };
}

export function isSongFavorite(id: number): boolean {
  return loadSongFavoriteIds().includes(id);
}
