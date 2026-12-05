"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { LOCALE_LABELS, LOCALES } from "@/lib/i18n/types";
import { getOshiBandLabel, getOshiBandOption, OSHI_BAND_OPTIONS } from "@/lib/oshi-themes";
import { cn } from "@/lib/utils";

export function DisplaySettingsPopover() {
  const { theme, toggleTheme, oshiBand, setOshiBand } = useTheme();
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const activeOshi = getOshiBandOption(oshiBand);
  const isLight = theme === "light";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const panelLabel =
    locale === "en" ? "Appearance & Language" : locale === "ja" ? "外観と言語" : "外观与语言";

  return (
    <div ref={rootRef} className="display-settings-wrap">
      <button
        type="button"
        className={cn("display-settings-trigger", open && "is-open")}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={panelLabel}
        title={panelLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <span
          className="display-settings-trigger__dot"
          style={{
            background: `linear-gradient(135deg, ${activeOshi.color}, ${activeOshi.lightColor})`,
          }}
          aria-hidden
        />
        <svg viewBox="0 0 20 20" className="display-settings-trigger__icon" fill="none" aria-hidden>
          <path
            d="M3.5 6h13M3.5 14h13M7.5 6a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Zm8.5 8a1.75 1.75 0 1 1-3.5 0 1.75 1.75 0 0 1 3.5 0Z"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open ? (
        <div className="display-settings-popover" role="dialog" aria-label={panelLabel}>
          <div className="display-settings-section">
            <p className="display-settings-label">
              {locale === "en" ? "Appearance" : locale === "ja" ? "テーマ" : "浅色 / 深色"}
            </p>
            <div className="display-settings-segmented">
              <button
                type="button"
                className={cn("display-settings-seg-btn", isLight && "is-active")}
                aria-pressed={isLight}
                onClick={() => {
                  if (!isLight) toggleTheme();
                }}
              >
                <svg viewBox="0 0 20 20" className="display-settings-seg-icon" fill="none" aria-hidden>
                  <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                <span>{t("theme.light")}</span>
              </button>
              <button
                type="button"
                className={cn("display-settings-seg-btn", !isLight && "is-active")}
                aria-pressed={!isLight}
                onClick={() => {
                  if (isLight) toggleTheme();
                }}
              >
                <svg viewBox="0 0 20 20" className="display-settings-seg-icon" fill="none" aria-hidden>
                  <path
                    d="M15.8 12.2A6.5 6.5 0 0 1 7.8 4.2a6.5 6.5 0 1 0 8 8Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{t("theme.dark")}</span>
              </button>
            </div>
          </div>

          <div className="display-settings-section">
            <p className="display-settings-label">{t("lang.switch")}</p>
            <div className="display-settings-segmented display-settings-segmented--3">
              {LOCALES.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={cn("display-settings-seg-btn", locale === opt && "is-active")}
                  aria-pressed={locale === opt}
                  onClick={() => setLocale(opt)}
                >
                  {LOCALE_LABELS[opt]}
                </button>
              ))}
            </div>
          </div>

          <div className="display-settings-section">
            <p className="display-settings-label">{t("oshi.title")}</p>
            <div className="display-settings-oshi-grid" role="listbox" aria-label={t("oshi.title")}>
              {OSHI_BAND_OPTIONS.map((option) => {
                const selected = option.id === oshiBand;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={cn("display-settings-oshi-btn", selected && "is-active")}
                    onClick={() => setOshiBand(option.id)}
                  >
                    <span
                      className="display-settings-oshi-dot"
                      style={{
                        background: `linear-gradient(135deg, ${option.color}, ${option.lightColor})`,
                      }}
                      aria-hidden
                    />
                    <span className="display-settings-oshi-name">
                      {getOshiBandLabel(option, locale)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
