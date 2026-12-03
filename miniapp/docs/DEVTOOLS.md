# 微信开发者工具：导入与真机预览

## 1. 安装

1. 打开 [开发者工具下载页](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html) 下载 **稳定版 Windows 64**
2. 或使用本机已下好的安装包：`%USERPROFILE%\Downloads\wechat_devtools_2.02.2609250_win32_x64.exe`
3. 安装完成后用微信扫码登录

## 2. 导入本项目

1. 先在本机执行：

```bash
cd miniapp
npm install
npm run build:weapp
```

2. 开发者工具 → **导入项目**（或「+」）
3. 目录选仓库里的 **`miniapp`**（不要只选 `dist`）
   - `project.config.json` 已设 `miniprogramRoot: "dist/"`
4. AppID：
   - 暂无正式号：选「测试号 / 游客」或保持 `touristappid`
   - 有正式号：写入 `project.private.config.json` 的 `appid`（可参考 `project.private.config.json.example`）

## 3. 本地调试

- 详情 → 本地设置 → 勾选「不校验合法域名…」（`project.private.config.json` 已默认 `urlCheck: false`）
- 点编译，确认首页 / 乐队 / 搜索 / 卡面 / 收藏可走通
- **预览** → 手机扫码真机看图是否加载

## 4. 提审前

- [ ] 换成正式 AppID
- [ ] 关闭「不校验合法域名」
- [ ] 按 [DOMAINS.md](./DOMAINS.md) 配好 downloadFile
- [ ] 隐私指引按 [PRIVACY.md](./PRIVACY.md) 填到公众平台
- [ ] 再走一遍 [SHIP.md](./SHIP.md) 验收清单
