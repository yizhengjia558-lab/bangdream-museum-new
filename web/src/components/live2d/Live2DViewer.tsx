"use client";

import { useEffect, useRef, useState } from "react";
import {
  createBestdoriLive2DModelJson,
  pickIdleMotionKey,
  pickShowcaseMotionKeys,
} from "@/lib/bestdori-live2d";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    Live2D?: unknown;
  }
}

const LIVE2D_CORE_SRC =
  "https://cdn.jsdelivr.net/gh/dylanNew/live2d/webgl/Live2D/lib/live2d.min.js";

let live2dCorePromise: Promise<void> | null = null;

function loadLive2DCore() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.Live2D) return Promise.resolve();
  if (!live2dCorePromise) {
    live2dCorePromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector(`script[src="${LIVE2D_CORE_SRC}"]`);
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener(
          "error",
          () => {
            live2dCorePromise = null;
            reject(new Error("Live2D core failed"));
          },
          { once: true }
        );
        return;
      }
      const script = document.createElement("script");
      script.src = LIVE2D_CORE_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        live2dCorePromise = null;
        script.remove();
        reject(new Error("Live2D core failed"));
      };
      document.head.appendChild(script);
    });
  }
  return live2dCorePromise;
}

/**
 * Bandori costume Live2D is thigh-up. Bounds include empty canvas below the
 * hem — use a high visual-bottom so default framing shows head→hem ("全身"
 * for this asset type) instead of a face crop.
 */
function fitModelToStage(
  model: import("pixi-live2d-display/cubism2").Live2DModel,
  stageWidth: number,
  stageHeight: number,
  padding = 0.9
) {
  model.scale.set(1);
  const bounds = model.getLocalBounds();
  if (!bounds.width || !bounds.height) return;

  // ~90% of bounds height ≈ hairline to hem for most costume models.
  const VISUAL_TOP = 0.02;
  const VISUAL_BOTTOM = 0.9;
  const visualSpan = Math.max(0.5, VISUAL_BOTTOM - VISUAL_TOP);
  const scale = Math.min(
    (stageWidth / bounds.width) * padding,
    (stageHeight / (bounds.height * visualSpan)) * padding
  );
  model.scale.set(scale);
  model.x = stageWidth / 2 - (bounds.x + bounds.width / 2) * scale;

  const visualBottom = (bounds.y + bounds.height * VISUAL_BOTTOM) * scale;
  const bottomInset = Math.max(0, stageHeight * 0.01);
  model.y = stageHeight - bottomInset - visualBottom;
}

function scheduleModelRefit(refit: () => void): () => void {
  refit();
  const rafId = requestAnimationFrame(refit);
  const t1 = window.setTimeout(refit, 120);
  const t2 = window.setTimeout(refit, 480);
  return () => {
    cancelAnimationFrame(rafId);
    window.clearTimeout(t1);
    window.clearTimeout(t2);
  };
}

/** Reject empty/transparent WebGL reads so gallery doesn't cache a black frame. */
function snapshotCanvas(canvas: HTMLCanvasElement): string | null {
  try {
    const probe = document.createElement("canvas");
    const maxW = 64;
    const scale = Math.min(1, maxW / Math.max(canvas.width, 1));
    probe.width = Math.max(1, Math.round(canvas.width * scale));
    probe.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = probe.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
    const { data } = ctx.getImageData(0, 0, probe.width, probe.height);
    let opaque = 0;
    for (let i = 3; i < data.length; i += 16) {
      if (data[i] > 12) opaque += 1;
    }
    if (opaque < 8) return null;

    try {
      const webp = canvas.toDataURL("image/webp", 0.88);
      if (webp.startsWith("data:image/webp")) return webp;
    } catch {
      /* fall through */
    }
    const png = canvas.toDataURL("image/png");
    return png.startsWith("data:image") ? png : null;
  } catch {
    return null;
  }
}

export function Live2DViewer({
  assetBundleName,
  className,
  onError,
  onStillFrame,
  zoom = 1,
  motionProfile = "idle",
}: {
  assetBundleName: string;
  className?: string;
  onError?: () => void;
  /** Fired once after a paused idle pose is painted (still mode). */
  onStillFrame?: (dataUrl: string) => void;
  zoom?: number;
  /** idle = loop idle; showcase = cycle flashy Motions for KiraFes; still = one frozen frame */
  motionProfile?: "idle" | "showcase" | "still";
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  const onErrorRef = useRef(onError);
  const onStillFrameRef = useRef(onStillFrame);
  const refitRef = useRef<(() => void) | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const still = motionProfile === "still";

  useEffect(() => {
    zoomRef.current = zoom;
    onErrorRef.current = onError;
    onStillFrameRef.current = onStillFrame;
  }, [zoom, onError, onStillFrame]);

  useEffect(() => {
    const host = hostRef.current;
    let cancelled = false;
    let app: import("pixi.js").Application | null = null;
    let model: import("pixi-live2d-display/cubism2").Live2DModel | null = null;
    let revokeModelJson: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let showcaseTimer: number | null = null;
    let cancelRefitTimers: (() => void) | null = null;
    let detachViewport: (() => void) | null = null;

    async function mount() {
      const host = hostRef.current;
      if (!host) return;

      try {
        await loadLive2DCore();
        if (cancelled) return;
        const { modelJsonUrl, revoke } = await createBestdoriLive2DModelJson(assetBundleName);
        if (cancelled) {
          revoke();
          return;
        }
        revokeModelJson = revoke;

        const PIXI = await import("pixi.js");
        const { Live2DModel } = await import("pixi-live2d-display/cubism2");
        if (cancelled) return;
        Live2DModel.registerTicker(PIXI.Ticker);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // Wait one frame so percentage/aspect-ratio parents have real box size.
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        if (cancelled) return;
        const width = Math.max(host.clientWidth || 0, 160);
        const height = Math.max(host.clientHeight || 0, 220);

        app = new PIXI.Application({
          backgroundAlpha: 0,
          antialias: true,
          width,
          height,
          resolution: dpr,
          autoDensity: true,
          // Needed so still-mode can snapshot the WebGL canvas.
          preserveDrawingBuffer: still,
        });

        const canvas = app.view as HTMLCanvasElement;
        canvas.style.position = "absolute";
        canvas.style.inset = "0";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";
        canvas.style.touchAction = "none";

        host.replaceChildren();
        host.appendChild(canvas);

        const loadedModel = await Live2DModel.from(modelJsonUrl, { autoInteract: !still });
        if (cancelled) {
          loadedModel.destroy();
          return;
        }
        model = loadedModel;

        const motionGroups = model.internalModel.motionManager.definitions ?? {};
        const keys = Object.keys(motionGroups);
        const idleKey = pickIdleMotionKey(keys);
        if (idleKey) model.motion(idleKey);

        if (motionProfile === "showcase") {
          const showcaseKeys = pickShowcaseMotionKeys(keys);
          let idx = 0;
          const playNext = () => {
            if (cancelled || !model || !showcaseKeys.length) return;
            const key = showcaseKeys[idx % showcaseKeys.length];
            idx += 1;
            try {
              model.motion(key, undefined, 2);
            } catch {
              /* ignore missing motion */
            }
            showcaseTimer = window.setTimeout(playNext, 5200);
          };
          showcaseTimer = window.setTimeout(playNext, 1800);
        }

        const refit = () => {
          if (!app || !model || !host) return;
          const w = host.clientWidth || width;
          const h = host.clientHeight || height;
          if (w <= 0 || h <= 0) return;
          app.renderer.resize(w, h);
          // Zoom-out (<1) shrinks padding. Zoom-in (>1) grows the scroll-body
          // host instead, so keep padding stable and let the taller stage enlarge the model.
          const zoom = zoomRef.current || 1;
          const padding = 0.9 * (zoom <= 1 ? zoom : 1);
          fitModelToStage(model, w, h, padding);
        };

        refitRef.current = refit;
        cancelRefitTimers = scheduleModelRefit(refit);
        app.stage.addChild(model);

        if (!still) {
          app.stage.interactive = true;
          app.stage.hitArea = app.screen;
          app.stage.on("pointermove", (event) => {
            model?.focus(event.global.x, event.global.y);
          });

          model.on("hit", (hitAreas: string[]) => {
            const groups = model?.internalModel.motionManager.definitions ?? {};
            const motionKeys = Object.keys(groups);
            const tapKey =
              motionKeys.find((key) => /tap/i.test(key)) ??
              (hitAreas.includes("body") ? motionKeys.find((key) => /body/i.test(key)) : undefined) ??
              motionKeys.find((key) => /jaan|kime|idle/i.test(key));
            if (tapKey) model?.motion(tapKey, undefined, 2);
          });
        }

        resizeObserver = new ResizeObserver(refit);
        resizeObserver.observe(host);

        const onOrientationOrViewport = () => {
          requestAnimationFrame(() => {
            refit();
            requestAnimationFrame(refit);
          });
        };
        window.addEventListener("orientationchange", onOrientationOrViewport);
        window.visualViewport?.addEventListener("resize", onOrientationOrViewport);
        detachViewport = () => {
          window.removeEventListener("orientationchange", onOrientationOrViewport);
          window.visualViewport?.removeEventListener("resize", onOrientationOrViewport);
        };

        if (!cancelled) setStatus("ready");

        if (still && !cancelled) {
          // Wait for layout + idle pose, then freeze and snapshot.
          await new Promise<void>((resolve) => window.setTimeout(resolve, 480));
          if (cancelled || !app || !model) return;
          refit();
          app.renderer.render(app.stage);
          app.ticker.stop();
          // One more paint after ticker stop so preserveDrawingBuffer is filled.
          app.renderer.render(app.stage);

          const snapshot = snapshotCanvas(canvas);
          if (snapshot) {
            onStillFrameRef.current?.(snapshot);
          } else if (!cancelled) {
            setStatus("failed");
            onErrorRef.current?.();
          }
        }
      } catch {
        if (!cancelled) {
          setStatus("failed");
          onErrorRef.current?.();
        }
      }
    }

    const raf = window.requestAnimationFrame(() => {
      if (!cancelled) setStatus("loading");
    });
    void mount();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      detachViewport?.();
      cancelRefitTimers?.();
      refitRef.current = null;
      if (showcaseTimer != null) window.clearTimeout(showcaseTimer);
      resizeObserver?.disconnect();
      model?.destroy();
      app?.destroy(true, { children: true, texture: true, baseTexture: true });
      revokeModelJson?.();
      if (host) host.replaceChildren();
    };
  }, [assetBundleName, motionProfile, still]);

  useEffect(() => {
    refitRef.current?.();
    requestAnimationFrame(() => refitRef.current?.());
  }, [zoom]);

  if (status === "failed") return null;

  return (
    <div className={cn("live2d-viewer", className)}>
      {status === "loading" ? <div className="live2d-viewer__loading" aria-hidden /> : null}
      <div ref={hostRef} className="live2d-viewer__canvas-host" />
    </div>
  );
}
