/**
 * Client-side 4K UHD upscaler for fullscreen card art preview.
 * Multi-step high-quality bicubic supersampling + subtle 3×3 unsharp mask
 * to preserve anime lineart crispness without halo artifacts.
 */

export interface Upscaled4KResult {
  url: string;
  width: number;
  height: number;
}

const TARGET_LONG_EDGE = 3840;
// Keep under iOS Safari's ~16.7MP canvas pixel limit (3840×2884 ≈ 11.07MP is safe).
const MAX_CANVAS_PIXELS = 12_000_000;
const MAX_CACHE_ENTRIES = 4;

const cache = new Map<string, Upscaled4KResult>();
const inFlight = new Map<string, Promise<Upscaled4KResult | null>>();

function setCache(key: string, value: Upscaled4KResult) {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, value);
  while (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (!oldestKey) break;
    const evicted = cache.get(oldestKey);
    cache.delete(oldestKey);
    if (evicted?.url.startsWith("blob:")) {
      URL.revokeObjectURL(evicted.url);
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function applyUnsharpMask(imageData: ImageData, amount = 0.28): ImageData {
  const { width: w, height: h, data: src } = imageData;
  const out = new Uint8ClampedArray(src.length);
  // Copy border pixels untouched
  out.set(src);

  const rowStride = w * 4;
  const centerWeight = 1 + 4 * amount;

  for (let y = 1; y < h - 1; y++) {
    const rowOffset = y * rowStride;
    for (let x = 1; x < w - 1; x++) {
      const i = rowOffset + x * 4;
      const top = i - rowStride;
      const bot = i + rowStride;
      const left = i - 4;
      const right = i + 4;

      out[i] =
        src[i] * centerWeight - (src[top] + src[bot] + src[left] + src[right]) * amount;
      out[i + 1] =
        src[i + 1] * centerWeight -
        (src[top + 1] + src[bot + 1] + src[left + 1] + src[right + 1]) * amount;
      out[i + 2] =
        src[i + 2] * centerWeight -
        (src[top + 2] + src[bot + 2] + src[left + 2] + src[right + 2]) * amount;
      out[i + 3] = src[i + 3];
    }
  }

  return new ImageData(out, w, h);
}

export function getCached4K(src: string): Upscaled4KResult | null {
  return cache.get(src) ?? null;
}

export function upscaleImageTo4K(src: string): Promise<Upscaled4KResult | null> {
  if (typeof window === "undefined" || !src) return Promise.resolve(null);

  const hit = cache.get(src);
  if (hit) return Promise.resolve(hit);

  const pending = inFlight.get(src);
  if (pending) return pending;

  const task = (async (): Promise<Upscaled4KResult | null> => {
    try {
      const img = await loadImage(src);
      if (!img || !img.naturalWidth || !img.naturalHeight) return null;

      const srcW = img.naturalWidth;
      const srcH = img.naturalHeight;
      const longEdge = Math.max(srcW, srcH);

      // Already 4K or larger — no upscaling needed.
      if (longEdge >= TARGET_LONG_EDGE) {
        return { url: src, width: srcW, height: srcH };
      }

      const scale = TARGET_LONG_EDGE / longEdge;
      let targetW = Math.round(srcW * scale);
      let targetH = Math.round(srcH * scale);

      if (targetW * targetH > MAX_CANVAS_PIXELS) {
        const clamp = Math.sqrt(MAX_CANVAS_PIXELS / (targetW * targetH));
        targetW = Math.max(srcW, Math.round(targetW * clamp));
        targetH = Math.max(srcH, Math.round(targetH * clamp));
      }

      // Two-step progressive upscale for cleaner edges than a single large jump.
      let sourceCanvas: HTMLCanvasElement | HTMLImageElement = img;
      if (targetW > srcW * 1.85) {
        const midW = Math.round((srcW + targetW) / 2);
        const midH = Math.round((srcH + targetH) / 2);
        const mid = document.createElement("canvas");
        mid.width = midW;
        mid.height = midH;
        const midCtx = mid.getContext("2d");
        if (midCtx) {
          midCtx.imageSmoothingEnabled = true;
          midCtx.imageSmoothingQuality = "high";
          midCtx.drawImage(img, 0, 0, midW, midH);
          sourceCanvas = mid;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);

      // Subtle sharpen pass to crisp up anime outlines after supersampling.
      try {
        const pixels = ctx.getImageData(0, 0, targetW, targetH);
        const sharpened = applyUnsharpMask(pixels, 0.26);
        ctx.putImageData(sharpened, 0, 0);
      } catch {
        // Cross-origin tainted canvas: fall back cleanly to original URL.
        return { url: src, width: srcW, height: srcH };
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.94)
      );
      if (!blob) return null;

      const blobUrl = URL.createObjectURL(blob);
      const result: Upscaled4KResult = { url: blobUrl, width: targetW, height: targetH };
      setCache(src, result);
      return result;
    } catch {
      return null;
    } finally {
      inFlight.delete(src);
    }
  })();

  inFlight.set(src, task);
  return task;
}
