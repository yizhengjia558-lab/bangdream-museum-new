import { View, Text, Image } from "@tarojs/components";
import Taro, { useRouter } from "@tarojs/taro";
import { usePrefs } from "../../lib/prefs";

type TabItem = {
  path: string;
  key: "nav.home" | "nav.bands" | "nav.music" | "nav.costumes" | "nav.events" | "nav.favorites";
  icon: string;
  activeIcon: string;
  mode: "switchTab" | "navigateTo";
};

const TABS: TabItem[] = [
  {
    path: "/pages/index/index",
    key: "nav.home",
    icon: "/assets/tab-home.png",
    activeIcon: "/assets/tab-home-active.png",
    mode: "switchTab",
  },
  {
    path: "/packageMedia/pages/music/index",
    key: "nav.music",
    icon: "/assets/tab-music.png",
    activeIcon: "/assets/tab-music-active.png",
    mode: "navigateTo",
  },
  {
    path: "/packageMedia/pages/costumes/index",
    key: "nav.costumes",
    icon: "/assets/tab-costumes.png",
    activeIcon: "/assets/tab-costumes-active.png",
    mode: "navigateTo",
  },
  {
    path: "/pages/events/index",
    key: "nav.events",
    icon: "/assets/tab-events.png",
    activeIcon: "/assets/tab-events-active.png",
    mode: "switchTab",
  },
  {
    path: "/pages/favorites/index",
    key: "nav.favorites",
    icon: "/assets/tab-fav.png",
    activeIcon: "/assets/tab-fav-active.png",
    mode: "switchTab",
  },
];

const NATIVE_TAB_SNIPS = [
  "pages/index/index",
  "pages/bands/index",
  "pages/events/index",
  "pages/favorites/index",
];

function currentRoute(): string {
  try {
    const pages = Taro.getCurrentPages();
    const cur = pages[pages.length - 1];
    return cur?.route || "";
  } catch {
    return "";
  }
}

function go(tab: TabItem) {
  if (tab.mode === "switchTab") {
    Taro.switchTab({ url: tab.path });
    return;
  }
  const pages = Taro.getCurrentPages();
  const route = pages[pages.length - 1]?.route || "";
  const target = tab.path.replace(/^\//, "");
  if (route.includes(target)) return;
  // Avoid stacking music ↔ costumes (and other non-tab pages).
  if (route.startsWith("packageMedia/") || pages.length >= 8) {
    Taro.redirectTo({ url: tab.path });
    return;
  }
  Taro.navigateTo({ url: tab.path });
}

/** Custom bar for non-tab pages so bottom nav stays visible everywhere. */
export function AppTabBar() {
  const { t, theme } = usePrefs();
  const router = useRouter();
  const route = currentRoute() || String(router.path || "").replace(/^\//, "");
  const isNativeTab = NATIVE_TAB_SNIPS.some((p) => route.includes(p));
  if (isNativeTab) return null;

  return (
    <View className={`app-tabbar ${theme === "dark" ? "app-tabbar--dark" : ""}`}>
      {TABS.map((tab) => {
        const active = route.includes(tab.path.replace(/^\//, ""));
        return (
          <View
            key={tab.path}
            className={`app-tabbar__item ${active ? "app-tabbar__item--active" : ""}`}
            onClick={() => go(tab)}
          >
            <Image
              className="app-tabbar__icon"
              src={active ? tab.activeIcon : tab.icon}
              mode="aspectFit"
            />
            <Text className="app-tabbar__text">{t(tab.key)}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function pageClass(theme: string, extra = ""): string {
  return ["page", theme === "dark" ? "page--dark" : "", extra].filter(Boolean).join(" ");
}
