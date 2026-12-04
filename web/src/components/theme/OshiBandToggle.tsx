"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useLocale } from "@/components/i18n/LocaleProvider";
import {
  getOshiBandLabel,
  getOshiBandOption,
  OSHI_BAND_OPTIONS,
  type OshiBandId,
} from "@/lib/oshi-themes";
import { cn } from "@/lib/utils";

export function OshiBandToggle({ className }: { className?: string }) {
  const { oshiBand, setOshiBand } = useTheme();
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const active = getOshiBandOption(oshiBand);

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

  const pick = (next: OshiBandId) => {
    setOshiBand(next);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn("oshi-switcher", className)}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t("oshi.title")}
        title={t("oshi.title")}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="oshi-toggle chrome-sticker-btn"
      >
        <span
          className="oshi-toggle__swatch"
          style={{
            background: `linear-gradient(135deg, ${active.color}, ${active.lightColor})`,
            boxShadow: `0 0 10px ${active.color}88`,
          }}
          aria-hidden
        />
        <span className="chrome-sticker-btn__label">
          {oshiBand === "default" ? t("oshi.label") : active.shortLabel}
        </span>
      </button>

      {open && (
        <div className="oshi-switcher-menu" role="listbox" aria-label={t("oshi.title")}>
          <p className="oshi-switcher-menu__title">{t("oshi.title")}</p>
          <ul className="oshi-switcher-menu__list">
            {OSHI_BAND_OPTIONS.map((option) => {
              const selected = option.id === oshiBand;
              const label = getOshiBandLabel(option, locale);
              return (
                <li key={option.id} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={cn(
                      "oshi-switcher-option",
                      selected && "oshi-switcher-option--active"
                    )}
                    onClick={() => pick(option.id)}
                  >
                    <span
                      className="oshi-switcher-option__dot"
                      style={{
                        background: `linear-gradient(135deg, ${option.color}, ${option.lightColor})`,
                        boxShadow: selected ? `0 0 10px ${option.color}99` : undefined,
                      }}
                      aria-hidden
                    />
                    <span className="oshi-switcher-option__name">{label}</span>
                    {selected ? (
                      <span className="oshi-switcher-option__check" aria-hidden>
                        ★
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
