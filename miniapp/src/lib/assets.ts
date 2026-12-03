/** GitHub Pages base for local /assets paths. */
export const DEFAULT_ASSET_BASE =
  "https://yizhengjia558-lab.github.io/bangdream-museum-new";

export function resolveAssetUrl(src?: string | null, assetBase = DEFAULT_ASSET_BASE): string {
  if (!src) return "";
  if (/^https?:\/\//i.test(src)) return src;
  const base = assetBase.replace(/\/$/, "");
  const pathPart = src.startsWith("/") ? src : `/${src}`;
  return `${base}${pathPart}`;
}

export function cardCover(
  card: {
    cover?: string;
    untrained_image?: string;
    trained_image?: string;
  },
  preferTrained = true
): string {
  if (preferTrained) {
    return card.trained_image || card.cover || card.untrained_image || "";
  }
  return card.untrained_image || card.cover || card.trained_image || "";
}

/**
 * List/grid thumbnails: prefer Bestdori trim_* (much smaller than full card CG),
 * otherwise resize via images.weserv.nl (webp).
 */
export function listThumbUrl(src?: string | null, width = 480): string {
  const full = resolveAssetUrl(src);
  if (!full) return "";

  // Bestdori full card → trim (mobile-friendly)
  if (/\/card_after_training\.png(\?|$)/i.test(full)) {
    return full.replace(/\/card_after_training\.png/i, "/trim_after_training.png");
  }
  if (/\/card_normal\.png(\?|$)/i.test(full)) {
    return full.replace(/\/card_normal\.png/i, "/trim_normal.png");
  }

  // Already a trim / logo / tiny asset — leave as-is
  if (/\/trim_|\/logo[LS]\.png|\/sdchara\.png/i.test(full)) {
    return full;
  }

  // Resize + webp for portraits, banners, GitHub Pages assets
  if (/^https?:\/\//i.test(full)) {
    const bare = full.replace(/^https?:\/\//i, "");
    return `https://images.weserv.nl/?url=${encodeURIComponent(bare)}&w=${width}&output=webp&q=72&n=-1`;
  }
  return full;
}

/** Detail / save / preview — always full resolution. */
export function detailImageUrl(src?: string | null): string {
  return resolveAssetUrl(src);
}

/** Bestdori official band wordmark. */
export function bandLogoUrl(bestdoriLogoId?: string | null): string {
  if (!bestdoriLogoId) return "";
  return `https://bestdori.com/assets/jp/band/logo/${bestdoriLogoId}_rip/logoL.png`;
}

export function defaultSdResourceName(characterId: number): string {
  return `sd${String(characterId).padStart(3, "0")}001`;
}

/** Q版 / LIVE SD 立绘 */
export function sdCharaUrl(sdResourceName?: string | null, characterId?: number | null): string {
  const name =
    (sdResourceName && String(sdResourceName).trim()) ||
    (characterId != null ? defaultSdResourceName(Number(characterId)) : "");
  if (!name) return "";
  return `https://bestdori.com/assets/jp/characters/livesd/${name}_rip/sdchara.png`;
}

export function preferLive2DRegion(assetBundleName: string): "jp" | "cn" {
  if (/^bili_/i.test(assetBundleName)) return "cn";
  return "jp";
}

/** Bestdori official Live2D viewer (open in web-view). */
export function live2dViewerUrl(assetBundleName?: string | null): string {
  if (!assetBundleName) return "";
  const region = preferLive2DRegion(assetBundleName);
  return `https://bestdori.com/tool/live2d/asset/${region}/live2d/chara/${assetBundleName}`;
}
