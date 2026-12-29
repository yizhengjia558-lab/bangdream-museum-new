"use client";

import { assetUrl } from "@/lib/utils";

const BAND_EMBLEMS = [
  "poppin-party",
  "afterglow",
  "pastel-palettes",
  "roselia",
  "hello-happy-world",
  "morfonica",
  "raise-a-suilen",
  "mygo",
] as const;

// 7 rows × 9 columns staggered matrix cycling through all 8 official band emblems
const ROWS = 7;
const COLS = 9;

/** Lightweight page backdrop — Twilight Mist (light) & night Live spotlights (dark) with large all-band emblem wallpaper. */
export function BangDreamPageBackground() {
  return (
    <div className="bd-page-bg bd-page-bg--lite" aria-hidden>
      <div className="bd-page-bg__gradient" />
      <div className="bd-page-bg__emblems">
        {Array.from({ length: ROWS }, (_, r) => (
          <div
            key={r}
            className={r % 2 === 1 ? "bd-page-bg__emblem-row is-shifted" : "bd-page-bg__emblem-row"}
          >
            {Array.from({ length: COLS }, (_, c) => {
              const slug = BAND_EMBLEMS[(r * 3 + c) % BAND_EMBLEMS.length];
              return (
                <span
                  key={c}
                  className="bd-page-bg__emblem-item"
                  style={{ backgroundImage: `url("${assetUrl(`/icons/bands/${slug}.svg`)}")` }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="bd-page-bg__stage" />
      <div className="bd-page-bg__glow" />
      <div className="bd-page-bg__vignette" />
    </div>
  );
}
