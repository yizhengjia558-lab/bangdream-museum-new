import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Local asset paths with optional GitHub Pages basePath prefix. */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";
/** Optional CDN origin for Bandori assets (e.g. Aliyun OSS) — speeds up China access. */
const assetCdn = process.env.NEXT_PUBLIC_ASSET_CDN?.replace(/\/$/, "") ?? "";

function safeDecodeSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function assetUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const qIndex = path.indexOf("?");
  const pathname = qIndex >= 0 ? path.slice(0, qIndex) : path;
  const query = qIndex >= 0 ? path.slice(qIndex + 1) : "";
  const segments = pathname.split("/").filter(Boolean);
  const encoded = `/${segments.map((s) => encodeURIComponent(safeDecodeSegment(s))).join("/")}`;
  const local = `${basePath}${encoded}`;
  const full =
    assetCdn && encoded.startsWith("/assets/")
      ? `${assetCdn}${encoded}`
      : local;
  return query ? `${full}?${query}` : full;
}
