# ZivPhotography

个人摄影作品集，收录高中一周记与城市、海岸和旅途影像。网站使用原生 HTML、CSS 和 JavaScript，支持按合集浏览，也可以从「循光看」的 9 个起点任选一条路线，每条欣赏 3–5 张照片。灯箱内可查看进度或更换起点。

## 环境

- Python 3（仅用于本地预览）
- 无需安装项目依赖，无需构建

## 本地预览

在项目根目录运行：

```powershell
python -m http.server 8000
```

浏览器打开 <http://localhost:8000>。

## 项目结构

```text
index.html              页面内容与关于信息
css/style.css           配色、排版与响应式样式
js/main.js              页面渲染、导航与灯箱交互
assets/photos.js        高中一周记照片清单
assets/collections.js   旅途合集信息与照片清单
assets/photos/          网页展示照片
assets/thumbs/          照片墙缩略图
tools/process-photos.ps1 高中照片处理脚本
```

## 更新作品

1. 高中照片放入处理脚本配置的源文件夹，运行 `powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\process-photos.ps1`。脚本会生成展示图、缩略图和 `assets/photos.js`。
2. 旅途合集的照片放入 `assets/photos/<合集目录>/`，对应缩略图放入 `assets/thumbs/<合集目录>/`，再更新 `assets/collections.js` 中的日期、文案与照片信息。
3. 首页和“关于”文案在 `index.html`；合集导航、灯箱及页面交互在 `js/main.js`；视觉样式在 `css/style.css`。
4. 本地预览确认后，再提交并推送更新。

## 部署

这是纯静态网站，无需服务端或构建流程。推送到 GitHub 后，在仓库 **Settings → Pages** 选择 `Deploy from a branch`、`main` 分支和根目录 `/`，保存后即可通过 GitHub Pages 访问。
