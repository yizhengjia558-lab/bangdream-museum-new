import { View, Text } from "@tarojs/components";
import { LOCALE_LABEL, type Locale } from "../../lib/i18n";
import { usePrefs } from "../../lib/prefs";

const LOCALES: Locale[] = ["zh", "en", "ja"];

export function PrefsBar() {
  const { locale, theme, setLocale, toggleTheme, t } = usePrefs();

  return (
    <View className="prefs-bar">
      <View className="prefs-bar__group">
        <Text className="prefs-bar__label">{t("lang.switch")}</Text>
        {LOCALES.map((l) => (
          <Text
            key={l}
            className={`prefs-bar__chip ${locale === l ? "prefs-bar__chip--on" : ""}`}
            onClick={() => setLocale(l)}
          >
            {LOCALE_LABEL[l]}
          </Text>
        ))}
      </View>
      <View className="prefs-bar__group">
        <Text
          className={`prefs-bar__chip ${theme === "light" ? "prefs-bar__chip--on" : ""}`}
          onClick={() => theme !== "light" && toggleTheme()}
        >
          {t("theme.light")}
        </Text>
        <Text
          className={`prefs-bar__chip ${theme === "dark" ? "prefs-bar__chip--on" : ""}`}
          onClick={() => theme !== "dark" && toggleTheme()}
        >
          {t("theme.dark")}
        </Text>
      </View>
    </View>
  );
}
