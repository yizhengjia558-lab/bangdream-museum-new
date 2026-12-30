import type { BestdoriRegion } from "@/lib/bestdori-assets";

let live2dProxyDisabledForSession = false;

export function isGitHubPagesHost() {
  if (typeof window === "undefined") return false;
  return window.location.hostname.endsWith(".github.io");
}

function resolveDevProxyOrigin() {
  if (typeof window === "undefined") return "";
  const { hostname, port, protocol } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1" || port === "3000") {
    return `${protocol}//${hostname}:3002`;
  }
  return "";
}

function resolveCommunityWorkerOrigin() {
  return process.env.NEXT_PUBLIC_COMMUNITY_API?.replace(/\/$/, "") ?? "";
}

/** Whether a same-origin `/bestdori-assets/` proxy exists (local :3002 or Cloudflare Pages). */
export function hasSameOriginAssetProxy() {
  if (resolveDevProxyOrigin()) return true;
  if (isGitHubPagesHost()) return false;
  return true;
}

/** Whether any CORS-capable Live2D asset proxy is available in this runtime. */
export function isLive2DProxyAvailable() {
  if (live2dProxyDisabledForSession) return false;
  if (resolveDevProxyOrigin()) return true;
  if (isGitHubPagesHost()) return Boolean(resolveCommunityWorkerOrigin());
  return true;
}

/** Short-circuit further Live2D proxy fetches if the remote proxy route is not deployed yet. */
export function markLive2DProxyUnavailable() {
  live2dProxyDisabledForSession = true;
}

/**
 * Bestdori CORS asset proxy URL:
 * - Local dev (:3000) -> local :3002 proxy
 * - GitHub Pages (*.github.io) -> Cloudflare Worker (`NEXT_PUBLIC_COMMUNITY_API/bestdori-assets/...`)
 * - Cloudflare Pages / self-hosted -> same-origin `${basePath}/bestdori-assets/...`
 */
export function getBestdoriAssetProxyUrl(assetPath: string) {
  const normalized = assetPath.replace(/^\/+/, "");
  const devOrigin = resolveDevProxyOrigin();
  if (devOrigin) {
    return `${devOrigin}/bestdori-assets/${normalized}`;
  }
  if (isGitHubPagesHost()) {
    const workerOrigin = resolveCommunityWorkerOrigin();
    return workerOrigin ? `${workerOrigin}/bestdori-assets/${normalized}` : "";
  }
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";
  return `${basePath}/bestdori-assets/${normalized}`;
}

export function getBestdoriApiProxyUrl(apiPath: string) {
  const normalized = apiPath.replace(/^\/+/, "");
  const devOrigin = resolveDevProxyOrigin();
  if (devOrigin) {
    return `${devOrigin}/bestdori-api/${normalized}`;
  }
  if (isGitHubPagesHost()) {
    const workerOrigin = resolveCommunityWorkerOrigin();
    return workerOrigin ? `${workerOrigin}/bestdori-api/${normalized}` : "";
  }
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";
  return `${basePath}/bestdori-api/${normalized}`;
}

/**
 * Rewrite any `https://bestdori.com/assets/...` URL to the same-origin EdgeOne/CF Pages
 * edge proxy (`/bestdori-assets/...`) when available, so China mobile users load all
 * assets without VPN. Leaves URLs untouched on GitHub Pages.
 */
export function maybeProxyBestdoriUrl(url: string): string {
  if (!url) return url;
  const prefix = "https://bestdori.com/assets/";
  if (url.startsWith(prefix) && hasSameOriginAssetProxy()) {
    const proxied = getBestdoriAssetProxyUrl(url.slice(prefix.length));
    if (proxied) return proxied;
  }
  return url;
}

/** @deprecated Use getBestdoriAssetProxyUrl */
export const getLive2DAssetProxyUrl = getBestdoriAssetProxyUrl;

export function getLive2DBuildDataProxyUrl(assetBundleName: string, region: BestdoriRegion = "jp") {
  return getBestdoriAssetProxyUrl(`${region}/live2d/chara/${assetBundleName}_rip/buildData.asset`);
}

export function getLive2DBundleAssetProxyUrl(
  bundleName: string,
  fileName: string,
  region: BestdoriRegion = "jp"
) {
  const bundle = bundleName.split("/").pop() ?? bundleName;
  const normalizedFile = fileName.replace(/\.bytes$/i, "");
  return getBestdoriAssetProxyUrl(`${region}/live2d/chara/${bundle}_rip/${normalizedFile}`);
}
