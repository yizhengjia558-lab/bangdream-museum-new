"use client";

import { useEffect } from "react";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=M+PLUS+Rounded+1c:wght@500;700;800&family=Noto+Sans+SC:wght@400;500;700&display=swap";

/** Loads web fonts asynchronously after first paint so slow/blocked font CDNs never block FCP. */
export function AsyncFonts() {
  useEffect(() => {
    if (document.querySelector(`link[data-async-fonts="1"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = GOOGLE_FONTS_HREF;
    link.setAttribute("data-async-fonts", "1");
    document.head.appendChild(link);
  }, []);

  return null;
}
