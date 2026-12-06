# 汪芷欣作品集

GitHub Pages 发布副本。站点入口位于 `dist/index.html`，HTML、样式、脚本和作品图片都在 `dist/`。保留作品集所需的姓名和肖像，发布副本已移除私人联系方式。

## 发布与更新

- 当前 GitHub 套餐未允许这个私有仓库使用 Pages。套餐支持后可继续使用此仓库，无需改变仓库可见性。
- 在有管理权限的仓库中选择 Settings → Pages → Build and deployment → Source → GitHub Actions。
- 向 `main` 推送更新会自动部署。仓库也可以从 Actions 手动运行 **Deploy portfolio to GitHub Pages**。
- 更新页面、样式或图片后运行 `node scripts/check-pages.mjs` 检查文件和相对链接。
- 只在改动 `src/` 的组件时运行 `npm ci`。更新轮播组件用 `npm run build:campaigns`，更新作品墙用 `npm run build:posters`。提交生成的 `dist/` 文件。
- 部署 URL 可在 Settings → Pages 或部署记录中查看。更新时请继续使用已脱敏的素材。
