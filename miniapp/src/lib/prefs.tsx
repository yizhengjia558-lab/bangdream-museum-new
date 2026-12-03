import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import Taro from "@tarojs/taro";
import { translate, type Locale } from "./i18n";

export type ThemeMode = "light" | "dark";

type PrefsCtx = {
  locale: Locale;
  theme: ThemeMode;
  setLocale: (l: Locale) => void;
  cycleLocale: () => void;
  toggleTheme: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
};

const KEY_LOCALE = "bd_mp_locale";
const KEY_THEME = "bd_mp_theme";
const ORDER: Locale[] = ["zh", "en", "ja"];

const PrefsContext = createContext<PrefsCtx | null>(null);

function readLocale(): Locale {
  try {
    const v = Taro.getStorageSync(KEY_LOCALE);
    if (v === "en" || v === "ja" || v === "zh") return v;
  } catch {
    /* ignore */
  }
  return "zh";
}

function readTheme(): ThemeMode {
  try {
    const v = Taro.getStorageSync(KEY_THEME);
    if (v === "dark" || v === "light") return v;
  } catch {
    /* ignore */
  }
  return "light";
}

export function PrefsProvider({ children }: PropsWithChildren) {
  const [locale, setLocaleState] = useState<Locale>("zh");
  const [theme, setThemeState] = useState<ThemeMode>("light");

  useEffect(() => {
    setLocaleState(readLocale());
    setThemeState(readTheme());
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    Taro.setStorageSync(KEY_LOCALE, next);
  }

  function cycleLocale() {
    const i = ORDER.indexOf(locale);
    setLocale(ORDER[(i + 1) % ORDER.length]);
  }

  function toggleTheme() {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    setThemeState(next);
    Taro.setStorageSync(KEY_THEME, next);
  }

  const value: PrefsCtx = {
    locale,
    theme,
    setLocale,
    cycleLocale,
    toggleTheme,
    t: (key, vars) => translate(locale, key, vars),
  };

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsCtx {
  const ctx = useContext(PrefsContext);
  if (!ctx) {
    return {
      locale: "zh",
      theme: "light",
      setLocale: () => undefined,
      cycleLocale: () => undefined,
      toggleTheme: () => undefined,
      t: (key, vars) => translate("zh", key, vars),
    };
  }
  return ctx;
}
