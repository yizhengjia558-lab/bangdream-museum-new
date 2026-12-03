# 邦邦图鉴馆 · 微信小程序 MVP

粉丝向非官方卡面图鉴。与现有 `web/` Next.js 站平行，不共用运行时。

## 功能（一期）

- 首页：乐队入口、人气成员、最近卡面、搜索入口
- 乐队 / 乐队详情 / 成员卡面网格 / 卡面详情（特训前/后）
- 本地收藏（`wx.setStorage`）
- 搜索（成员 / 乐队 / 卡名）

不做：Live2D、曲库播放、登录云同步。

## 命令

```bash
cd miniapp
npm install
npm run build:data    # 从 web 导出瘦身 JSON
npm run build:weapp   # 编译到 dist/
npm run dev:weapp     # 监听编译
```

用微信开发者工具打开本目录（`miniprogramRoot` 指向 `dist/`），填入你的 AppID。

## 文档

- [开发者工具导入 / 真机预览](docs/DEVTOOLS.md) ← **下一步从这里开始**
- [合法域名清单](docs/DOMAINS.md)
- [上线准备清单](docs/LAUNCH_CHECKLIST.md)
- [隐私指引草案](docs/PRIVACY.md)
- [提审与验收](docs/SHIP.md)

## 数据与图片

- 轻量 JSON：`src/data/`（meta / bands / characters / home / character-cards）
- 卡面大表：`src/packageDetail/data/cards.json`（仅分包，避免主包超 2MB）
- 卡面图优先 Bestdori HTTPS；立绘本地路径拼 `ASSET_BASE`（默认 GitHub Pages）

本地构建体积约：主包 ~331 KB，分包 ~1.45 MB（均 < 2 MB）。
