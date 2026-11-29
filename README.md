# Misaya2314 的个人主页

网站地址：https://misaya2314.github.io/

源码仓库：https://github.com/Misaya2314/Misaya2314.github.io

静态个人主页与博客。页面采用 Claus 风格的主栏与右侧目录布局，以及 U.S. Graphics 风格的灰色表头、细边框和朴素导航。使用 HTML、CSS、浏览器 JavaScript 和无第三方依赖的 Node.js 构建脚本。

## 本地使用

需要 Node.js 20 或以上版本，不需要安装依赖。

```sh
npm run build
npm run check
npm run dev
```

预览地址为 http://127.0.0.1:4173。发布内容是 `dist/` 文件夹；构建出的页面互相使用相对链接，支持域名根目录或 GitHub Pages 项目子目录。

## 替换个人内容

- `content/profile.json` 保存显示名、简介、技术方向、联系方式、教育、实习、技能和语言证书。`sampleContent` 控制示例履历提示。
- `content/projects.json` 按展示顺序保存项目。`role` 概括负责的工作，`contributions` 可以逐条展开，`tags` 和 `result` 分别填写技术与成果。`repository` 和 `demo` 可放外链，`demoLabel` 可指定链接文字。
- 在 `content/posts/` 新建 Markdown 文件，例如 `first-note.md`。文件名使用小写英文字母、数字或连字符。文件开头用两行 `---` 包住文章信息，各字段各占一行，例如 `title: 第一篇笔记`、`date: 2026-11-29`、`category: 技术` 和 `summary: 一句话摘要`。第二行 `---` 之后写正文。分类可填“技术”或“随笔”。
- `public/site.css`：样式与移动端布局。
- `scripts/views.mjs`：页面结构与模板。

技术文章和随笔分别生成 `technical.html` 和 `essays.html`，关闭 JavaScript 后也能独立浏览。`writing.html` 为完整文章归档，支持分类筛选和搜索。

`siteUrl` 留空时不会生成带有错误网址的 canonical 和 sitemap；公开发布时请填真实站点根地址。例如 `https://用户名.github.io/仓库名/`。构建脚本也支持 `SITE_URL` 环境变量覆盖它。

Markdown 支持标题、普通段落、列表、代码块、引用、表格、粗体、行内代码和链接。暂不支持原始 HTML、多级列表或插件扩展。

## 履历

`resume.html` 从配置和项目内容自动生成，可点击“打印 / 保存 PDF”，使用浏览器的 PDF 功能保存。

## 部署

### GitHub Pages

本项目使用 GitHub Actions 自动发布。推送到 `main` 分支后，`.github/workflows/pages.yml` 会构建、检查并发布网站。也可以在仓库的 Actions 页面手动运行。

工作流根据仓库的 Pages 地址设置站点 URL。构建结果 `dist/` 不提交到源码仓库。

### Vercel / 其他静态托管

构建命令为 `npm run build`，输出目录为 `dist`。也可以直接上传构建后的整个 `dist/`。
