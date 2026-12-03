import Taro from "@tarojs/taro";

const KEY = "bd_mp_card_favorites_v1";
const META_KEY = "bd_mp_card_favorite_meta_v1";

export type FavoriteMeta = {
  id: string;
  card_name: string;
  character_name_cn: string;
  cover: string;
};

export function loadFavoriteIds(): string[] {
  try {
    const raw = Taro.getStorageSync(KEY);
    if (Array.isArray(raw)) return raw.map(String);
    if (typeof raw === "string" && raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    }
  } catch {
    /* ignore */
  }
  return [];
}

export function loadFavoriteMetas(): FavoriteMeta[] {
  try {
    const raw = Taro.getStorageSync(META_KEY);
    if (Array.isArray(raw)) return raw as FavoriteMeta[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveFavoriteIds(ids: string[]) {
  Taro.setStorageSync(KEY, ids);
}

function saveFavoriteMetas(metas: FavoriteMeta[]) {
  Taro.setStorageSync(META_KEY, metas);
}

export function toggleFavorite(
  id: string,
  meta?: Omit<FavoriteMeta, "id">
): { ids: string[]; liked: boolean } {
  const key = String(id);
  const cur = loadFavoriteIds();
  const metas = loadFavoriteMetas();
  if (cur.includes(key)) {
    const ids = cur.filter((x) => x !== key);
    saveFavoriteIds(ids);
    saveFavoriteMetas(metas.filter((m) => m.id !== key));
    return { ids, liked: false };
  }
  const ids = [key, ...cur];
  saveFavoriteIds(ids);
  if (meta) {
    saveFavoriteMetas([{ id: key, ...meta }, ...metas.filter((m) => m.id !== key)]);
  }
  return { ids, liked: true };
}

export function isFavoriteId(id: string): boolean {
  return loadFavoriteIds().includes(String(id));
}
