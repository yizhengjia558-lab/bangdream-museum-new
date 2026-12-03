import { useMemo } from "react";
import { View, Text, Button, WebView } from "@tarojs/components";
import Taro, { useRouter, useLoad } from "@tarojs/taro";
import { AppTabBar, pageClass } from "../../../components/AppTabBar";
import { copyText } from "../../../lib/media";
import { usePrefs } from "../../../lib/prefs";
import "./index.scss";

export default function Live2DPage() {
  const { theme } = usePrefs();
  const router = useRouter();
  const url = useMemo(() => decodeURIComponent(String(router.params.url || "")), [router.params.url]);
  const title = useMemo(
    () => decodeURIComponent(String(router.params.title || "Live2D")),
    [router.params.title]
  );

  useLoad(() => {
    Taro.setNavigationBarTitle({ title: title.slice(0, 12) || "Live2D" });
  });

  if (!url) {
    return (
      <View className={pageClass(theme)}>
        <Text className="empty">缺少 Live2D 地址</Text>
        <AppTabBar />
      </View>
    );
  }

  return (
    <View className={pageClass(theme, "live2d-page")}>
      <View className="live2d-page__toolbar">
        <Text className="live2d-page__tip">若白屏，请复制链接到手机浏览器打开（需配置业务域名）</Text>
        <Button className="btn btn--ghost" onClick={() => copyText(url)}>
          复制链接
        </Button>
        <Button className="btn btn--ghost" onClick={() => void saveFallback(url)}>
          保存说明
        </Button>
      </View>
      <WebView src={url} className="live2d-page__web" />
      <AppTabBar />
    </View>
  );
}

function saveFallback(url: string) {
  copyText(url, "Live2D 为网页查看器，已复制链接；请在浏览器中截图保存");
}
