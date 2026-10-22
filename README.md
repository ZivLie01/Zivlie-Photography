# Ziv's Personal Web · 高中一周

2022 年 3 月 7 日—11 日（周一至周五）的高中摄影作品集，另附五月 / 夏末 / 十一月的番外照片。

## 目录结构

```text
index.html          首页（单页结构：首屏 / 一周 / 番外 / 关于）
css/style.css       样式
js/main.js          渲染与交互（灯箱、首屏轮播、滚动显现）
assets/photos.js    照片清单（由脚本自动生成，勿手改）
assets/photos/      网页展示图（长边 2000px）
assets/thumbs/      网格缩略图（长边 900px）
tools/process-photos.ps1  照片处理脚本
```

## 重新生成照片

修改 `tools/process-photos.ps1` 顶部的 `$srcDir`（源照片文件夹），然后运行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\process-photos.ps1
```

脚本会按 EXIF 拍摄日期把照片分到「周一—周五」与各番外分组，生成展示图、缩略图和 `assets/photos.js`。重复运行会跳过已生成的文件。

## 修改文案

- 各天的说明文字在 `js/main.js` 顶部的 `CAPTIONS` 对象里。
- 首屏标题、关于页文字在 `index.html` 里直接修改。

## 本地预览

直接双击 `index.html` 即可；也可以用任意静态服务器：

```powershell
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 部署

纯静态站点，推送到 GitHub 仓库后可用 GitHub Pages / Vercel / Netlify 一键部署，无需任何构建步骤。
