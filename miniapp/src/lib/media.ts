import Taro from "@tarojs/taro";

/** Fullscreen gallery preview (WeChat native). */
export function previewImages(urls: string[], current?: string) {
  const list = urls.filter(Boolean);
  if (!list.length) {
    Taro.showToast({ title: "暂无图片", icon: "none" });
    return;
  }
  Taro.previewImage({
    urls: list,
    current: current && list.includes(current) ? current : list[0],
  });
}

async function ensureAlbumPermission(): Promise<boolean> {
  try {
    const setting = await Taro.getSetting();
    if (setting.authSetting["scope.writePhotosAlbum"]) return true;
    try {
      await Taro.authorize({ scope: "scope.writePhotosAlbum" });
      return true;
    } catch {
      const modal = await Taro.showModal({
        title: "需要相册权限",
        content: "保存图片到相册需要授权，请在设置中开启。",
        confirmText: "去设置",
      });
      if (modal.confirm) await Taro.openSetting();
      return false;
    }
  } catch {
    return false;
  }
}

/** Download remote image and save to album. */
export async function saveImageToAlbum(url: string, tip = "已保存到相册") {
  if (!url) {
    Taro.showToast({ title: "暂无图片", icon: "none" });
    return;
  }
  const ok = await ensureAlbumPermission();
  if (!ok) return;

  Taro.showLoading({ title: "保存中…", mask: true });
  try {
    const dl = await Taro.downloadFile({ url });
    if (dl.statusCode !== 200 || !dl.tempFilePath) {
      throw new Error("download failed");
    }
    await Taro.saveImageToPhotosAlbum({ filePath: dl.tempFilePath });
    Taro.showToast({ title: tip, icon: "success" });
  } catch {
    Taro.showToast({ title: "保存失败，请检查域名与权限", icon: "none" });
  } finally {
    Taro.hideLoading();
  }
}

export function copyText(text: string, tip = "已复制链接") {
  if (!text) return;
  Taro.setClipboardData({
    data: text,
    success: () => Taro.showToast({ title: tip, icon: "none" }),
  });
}
