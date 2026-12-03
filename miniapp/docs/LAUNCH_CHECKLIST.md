# 微信小程序上线准备清单（个人主体）

粉丝向非官方图鉴。提交前请逐项完成。

## 1. 账号与类目

- [ ] 注册 [微信公众平台](https://mp.weixin.qq.com/) 小程序，完成个人主体认证
- [ ] 记下 AppID，填入 `project.config.json` / `project.private.config.json`
- [ ] 选择可用类目（个人主体可选类目较少；常见尝试「文娱 > 动漫」或工具类，以后台为准）
- [ ] 准备名称、简介、图标（避免使用官方商标作为小程序名称，如勿直接用「BanG Dream」独占官方感命名）

建议名称示例：`邦邦图鉴馆` / `乐队少女卡册`（需自行查重）

## 2. 隐私与合规文案

- [ ] 在公众平台配置《用户隐私保护指引》（可参考本仓库 `docs/PRIVACY.md`）
- [ ] 简介中注明：**粉丝向非官方、与 Bushiroad / 游戏官方无关**
- [ ] 确认一期不做未授权原曲在线试听（降低审核与投诉风险）
- [ ] 准备素材下架预案（收到权利人投诉时能快速关闭图片外链或整包下架）

## 3. 服务器域名（必做）

微信要求业务域名在后台「开发 > 开发管理 > 开发设置」配置：

| 类型 | 用途 | 建议 |
|------|------|------|
| request 合法域名 | 拉取 JSON 目录 | 自有备案 HTTPS，或先把 JSON 打进分包免 request |
| downloadFile 合法域名 | 图片 | `bestdori.com` 可能不稳定；**强烈建议镜像到自有 OSS/CDN** |
| 业务域名 | 若有 H5 | 个人主体通常无 web-view，可跳过 |

一期默认：

- 目录 JSON：打包进小程序 `src/data/`（由 `export-miniapp-catalog` 生成）
- 卡面图：优先 Bestdori HTTPS 图床；立绘本地路径用 `ASSET_BASE` 拼到 GitHub Pages

若使用 GitHub Pages 作图床，需把该域名加入 downloadFile 合法域名（且须备案要求以微信当期规则为准）。

## 4. 开发工具

详见 [DEVTOOLS.md](./DEVTOOLS.md)、[DOMAINS.md](./DOMAINS.md)。

- [ ] 安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
- [ ] 导入本仓库 **`miniapp/`**（`miniprogramRoot` 指向 `dist/`，勿只开 dist）
- [ ] 本地调试关闭域名校验；提审前打开并按 DOMAINS 配好 downloadFile

## 5. 构建与预览

```bash
cd miniapp
npm install
npm run build:data   # 从 web 导出瘦身 JSON
npm run build:weapp  # 输出到 dist/
```

开发者工具导入 `miniapp/dist`（或按 Taro 配置的输出目录），真机预览。

## 6. 提审前自检

- [x] 主包 < 2MB，分包体积合规（本地构建约主包 331 KB / 分包 1.45 MB）
- [ ] 首页 / 乐队 / 成员 / 卡面 / 搜索 / 收藏全流程可走通（开发者工具 + 真机）
- [ ] 收藏重启后仍在
- [x] 无 Live2D、无曲库播放入口（或已隐藏）
- [ ] 隐私弹窗 / 指引已配置（若后台要求）
- [ ] `project.config.json` 的 `appid` 已换成正式 AppID（当前为 `touristappid`）
