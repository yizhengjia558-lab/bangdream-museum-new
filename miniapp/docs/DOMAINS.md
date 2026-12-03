# downloadFile / 合法域名清单

一期 JSON 已打进包内，**一般不需要 request 域名**。图片走外链，提审前必须在公众平台配置：

**开发 → 开发管理 → 开发设置 → 服务器域名 → downloadFile 合法域名**

| 域名 | 用途 |
|------|------|
| `bestdori.com` | 卡面图 / trim 缩略图 / Live2D |
| `yizhengjia558-lab.github.io` | 成员立绘 / 头像（`ASSET_BASE`） |
| `images.weserv.nl` | 列表图压缩代理（webp 缩略图） |

说明：

- 微信只认根域名（不要带 `https://`、不要带路径）。
- GitHub Pages 是否允许作为个人主体 downloadFile 域名，以微信当期规则为准；若被拒，把立绘镜像到已备案 OSS/CDN。
- 本地调试可用 `project.private.config.json` 里 `urlCheck: false`；**提审前必须开启校验并配好域名**。
