---
title: 从一篇 Markdown 到一张网页
date: 2026-10-25
category: 技术
tags: Web,静态网站,工程实践
summary: 梳理静态博客的内容组织、构建和部署流程，让写作与页面样式各归其位。
sample: true
---

## 先把内容放好

一个内容网站可以分成三部分：**资料**、**模板**和**生成后的页面**。文章用 Markdown 写，个人介绍放在配置文件里，模板负责统一排版。

```text
content/
  profile.json       # 个人资料
  projects.json      # 项目记录
  posts/             # Markdown 文章
scripts/
  build.mjs          # 生成静态页面
dist/                # 可以直接部署的文件
```

文件夹看起来很简单，但这种分工会让日后的更新轻松许多。修改一篇文章，不需要重新调整整个页面的 HTML。

## 构建时做什么

构建过程读取文章，解析标题和日期，再套入模板。列表页和文章页可以在同一次构建中生成。

```javascript
const articles = await readArticles('content/posts');

for (const article of articles) {
  const page = renderArticle(article);
  await writePage(article.slug, page);
}
```

这里的代码说明生成流程，不代表需要访问者的浏览器执行这些步骤。访问者只需要加载已经生成的页面。

## 更新与部署

| 你修改的内容 | 对应的位置 |
| --- | --- |
| 个人介绍、联系方式 | profile.json |
| 项目与成果 | projects.json |
| 技术文章或随笔 | posts 目录 |
| 配色与排版 | site.css |

通常的更新顺序是：

1. 修改内容文件。
2. 在本地构建并检查。
3. 提交到代码仓库。
4. 由托管平台发布生成结果。

> 让构建承担重复工作，把维护网站的精力留给内容。

## 留一点扩展空间

文章搜索可以先在浏览器里完成。以后如果需要评论或表单，也可以接入外部服务，而不必重新搭建整个网站。

第一版最值得保证的，是链接清楚、正文易读，以及每次更新都足够简单。
