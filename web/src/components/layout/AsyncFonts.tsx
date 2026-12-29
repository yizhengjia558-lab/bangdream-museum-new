"use client";

import { useEffect } from "react";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=M+PLUS+Rounded+1c:wght@500;700;800&family=Noto+Sans+SC:wght@400;500;700&display=swap";

/** Loads web fonts asynchronously after idle/first paint so slow/blocked font CDNs never delay page load. */
export function AsyncFonts() {
  useEffect(() => {
    const load = () => {
      if (document.querySelector(`link[data-async-fonts="1"]`)) return;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = GOOGLE_FONTS_HREF;
      link.media = "print";
      link.onload = () => {
        link.media = "all";
      };
      link.setAttribute("data-async-fonts", "1");
      document.head.appendChild(link);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(load, { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(load, 800);
    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
