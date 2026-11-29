import path from 'node:path';

const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const href = (current, target) => esc(path.posix.relative(path.posix.dirname(current), target) || path.posix.basename(target));
const external = (value) => /^(https?:\/\/|mailto:)/i.test(value || '') ? esc(value) : '';
const postPath = (post) => `posts/${post.slug}.html`;
const projectPath = (project) => `projects/${project.slug}.html`;

export function createViews({ profile, projects, posts, siteUrl, renderMarkdown }) {
  const nav = [
    ['home', 'index.html', '首页'],
    ['projects', 'projects.html', '项目'],
    ['technical', 'technical.html', '技术'],
    ['essays', 'essays.html', '随笔'],
    ['about', 'about.html', '关于'],
    ['resume', 'resume.html', '履历']
  ];
  const sample = (item) => item.sample ? '<span class="sample-label">（示例）</span>' : '';
  const notice = (text) => `<p class="content-notice">${esc(text)}</p>`;
  const section = (id, title, body, more = '') => `<section class="content-section" id="${id}"><div class="section-head"><h2>${esc(title)}</h2>${more}</div>${body}</section>`;
  const pageTitle = (title) => `<header class="page-heading"><h1>${esc(title)}</h1></header>`;
  function projectLinks(project) {
    return [['repository', '项目源码'], ['demo', project.demoLabel || '在线演示']]
      .filter(([key]) => external(project[key]))
      .map(([key, label]) => `<a href="${external(project[key])}">${esc(label)}</a>`).join(' · ');
  }
  function projectList(items, current) {
    return `<div class="project-list">${items.map((project) => {
      const links = projectLinks(project);
      return `<article class="project-entry">
        <h3><a href="${href(current, projectPath(project))}">${esc(project.title)}</a>${sample(project)}</h3>
        <p>${esc(project.role || project.description)}</p>
        <p class="project-stack">${project.tags.map(esc).join(' · ')}</p>
        <p>${esc(project.result)}${links ? ` <span class="project-links">${links}</span>` : ''}</p>
      </article>`;
    }).join('')}</div>`;
  }
  const sampleNotice = profile.sampleContent || projects.some((project) => project.sample)
    ? '部分内容为示例。' : posts.some((post) => post.sample) ? '部分文章为示例。' : '';

  function postTable(items, current, withCategory = true) {
    return `<div class="table-wrap"><table class="post-table"><thead><tr><th scope="col" class="date-column">日期</th><th scope="col">文章</th>${withCategory ? '<th scope="col" class="category-column">分类</th>' : ''}</tr></thead><tbody>${items.map((post) => `<tr data-post data-category="${esc(post.category)}" data-search="${esc([post.title, post.summary, ...post.tags].join(' ').toLocaleLowerCase())}"><td class="post-date"><time datetime="${post.date}">${post.date}</time></td><td><a href="${href(current, postPath(post))}">${esc(post.title)}</a></td>${withCategory ? `<td class="post-category"><a href="${href(current, post.category === '技术' ? 'technical.html' : 'essays.html')}">${post.category}</a></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  }

  function sidebar(current, article) {
    if (article?.toc) return `<aside class="sidebar toc-sidebar"><section><h2>目录</h2>${article.toc}</section></aside>`;
    if (article) return `<aside class="sidebar"><section><h2>文章</h2><a href="${href(current, 'writing.html')}">归档</a></section></aside>`;
    return `<aside class="sidebar"><section><h2>联系</h2><ul class="contact-list"><li><a href="${external(profile.github)}" target="_blank" rel="noreferrer">GitHub</a></li>${profile.email ? `<li><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></li>` : ''}<li><a href="${href(current, 'resume.html')}">履历</a></li></ul></section><section><h2>文章</h2><a href="${href(current, 'writing.html')}">归档</a></section></aside>`;
  }

  function shell({ current, title, description = profile.description, active, body, lead = '', article = null }) {
    const url = siteUrl ? `${siteUrl}/${current}` : '';
    return `<!doctype html>
<html lang="zh-CN"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light">
  <title>${esc(title)} · ${esc(profile.name)}</title><meta name="description" content="${esc(description)}">
  <meta property="og:title" content="${esc(title)} · ${esc(profile.name)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${article ? 'article' : 'website'}">
  ${url ? `<link rel="canonical" href="${esc(url)}"><meta property="og:url" content="${esc(url)}">` : ''}
  <link rel="icon" href="${href(current, 'assets/favicon.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${href(current, 'assets/site.css')}">
  <link rel="alternate" type="application/rss+xml" title="${esc(profile.name)} 的文章" href="${href(current, 'feed.xml')}"><script src="${href(current, 'assets/main.js')}" defer></script>
</head><body id="top">
  <a class="skip-link" href="#main">跳到正文</a><div class="site">
    <header class="site-header${lead ? ' home-header' : ''}"><a class="site-name" href="${href(current, 'index.html')}">${esc(profile.name)}</a>
      <nav class="main-nav" aria-label="主导航">${nav.map(([key, target, label]) => `<a href="${href(current, target)}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    </header>
    <main id="main" tabindex="-1">${lead}<div class="page-layout"><div class="page-content">${body}</div>${sidebar(current, article)}</div></main>
    <footer class="site-footer">${sampleNotice ? `<span class="sample-notice">${sampleNotice}</span>` : ''}<nav aria-label="页脚"><a href="${href(current, 'colophon.html')}">关于本站</a> · <a href="${href(current, 'feed.xml')}">RSS</a></nav></footer>
  </div><div class="sr-only" id="announcement" role="status" aria-live="polite"></div>
</body></html>`;
  }

  const skillTable = `<div class="table-wrap"><table class="info-table"><tbody>${profile.skills.map((group) => `<tr><th scope="row">${esc(group.category.split('/')[0].trim())}</th><td>${group.items.map(esc).join('、')}</td></tr>`).join('')}</tbody></table></div>`;
  const experienceList = (items) => `<div class="experience-list">${items.map((item) => `<section><h3>${esc(item.organization)} · ${esc(item.title)}</h3><p>${esc(item.date)}</p><p>${esc(item.description)}</p></section>`).join('')}</div>`;
  const education = profile.education?.length ? section('education', '教育背景', experienceList(profile.education)) : '';
  const credentials = profile.certifications?.length ? section('certifications', '语言证书', `<p>${profile.certifications.map(esc).join(' · ')}</p>`) : '';
  const experience = section('experience', profile.education ? '实习经历' : '经历', experienceList(profile.experience));
  const contact = `<div class="table-wrap"><table class="info-table"><tbody><tr><th scope="row">GitHub</th><td><a href="${external(profile.github)}" target="_blank" rel="noreferrer">${esc(profile.name)}</a></td></tr>${profile.email ? `<tr><th scope="row">邮箱</th><td><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></td></tr>` : ''}</tbody></table></div>`;

  const homeIntro = `<header class="intro"><h1>${esc(profile.intro)}</h1><p>${esc(profile.bio)}</p><img class="workstation" src="assets/workstation.png" width="168" height="108" alt=""></header>`;
  const recentPosts = posts.length ? section('writing', '近期文章', postTable(posts, 'index.html')) : '';
  const home = section('projects', '项目', projectList(projects.slice(0, 2), 'index.html'), '<a href="projects.html">全部项目 <span aria-hidden="true">→</span></a>') + recentPosts;

  function writingPage(current, category = '全部') {
    const items = category === '全部' ? posts : posts.filter((post) => post.category === category);
    const title = category === '技术' ? '技术文章' : category === '随笔' ? '随笔' : '文章归档';
    if (items.length === 0) return `${pageTitle(title)}<p>暂无文章。</p>`;
    return `${pageTitle(title)}<div class="writing-tools" data-filter-tools data-default-category="${category}" hidden>${category === '全部' ? '<div class="filter-tabs" role="group" aria-label="按文章分类筛选"><button type="button" data-filter="全部" aria-pressed="true">全部</button><button type="button" data-filter="技术" aria-pressed="false">技术</button><button type="button" data-filter="随笔" aria-pressed="false">随笔</button></div>' : ''}<label class="search-field"><span class="sr-only">搜索文章标题、摘要或标签</span><input id="post-search" type="search" placeholder="搜索文章" autocomplete="off"></label></div><p class="sr-only" id="result-count" role="status" aria-live="polite">${items.length} 篇文章</p>${postTable(items, current, category === '全部')}<div class="empty-state" id="empty-state" hidden><p>没有找到匹配的文章。</p><button class="plain-button" id="reset-search" type="button">清除搜索</button></div>`;
  }

  const about = `${pageTitle('关于我')}<p>${esc(profile.bio)}</p>${education}${experience}${section('skills', '技能与工具', skillTable)}${credentials}${section('contact', '联系', contact)}`;
  const resume = `<div class="resume-toolbar">${pageTitle('履历')}<button type="button" class="plain-button" data-print hidden>打印 / 保存 PDF</button></div>${profile.sampleContent ? notice('示例履历') : ''}<div class="resume-content"><header><h2>${esc(profile.name)}</h2><p>${esc(profile.role)}</p><p><a href="${external(profile.github)}">${esc(profile.github)}</a>${profile.email ? ` · ${esc(profile.email)}` : ''}</p></header>${education}${experience}${section('projects', '项目', projectList(projects, 'resume.html'))}${section('skills', '技能', skillTable)}${credentials}</div>`;
  const colophon = `${pageTitle('关于本站')}<div class="prose"><p>这里是 ${esc(profile.name)} 的个人主页，用于整理项目、技术文章与随笔。</p><h2>设计</h2><p>布局参考 <a href="https://conclave.cs.tsukuba.ac.jp/" rel="noreferrer">Claus Aranha 的主页</a>，导航、表格和边框参考 <a href="https://usgraphics.com/" rel="noreferrer">U.S. Graphics Company</a>。页面采用白底、灰色栏目、蓝色链接和系统字体。</p><h2>内容与维护</h2><p>文章以 Markdown 保存，个人资料与项目使用配置文件管理，构建后生成独立的 HTML 页面。网站可以部署到静态托管平台。</p></div>`;
  const pages = [
    { path: 'index.html', title: '首页', active: 'home', lead: homeIntro, body: home },
    { path: 'projects.html', title: '项目', active: 'projects', body: `${pageTitle('项目')}${projectList(projects, 'projects.html')}` },
    { path: 'writing.html', title: '文章归档', active: 'writing', body: writingPage('writing.html') },
    { path: 'technical.html', title: '技术文章', active: 'technical', body: writingPage('technical.html', '技术') },
    { path: 'essays.html', title: '随笔', active: 'essays', body: writingPage('essays.html', '随笔') },
    { path: 'about.html', title: '关于我', active: 'about', body: about },
    { path: 'resume.html', title: '履历', active: 'resume', body: resume },
    { path: 'colophon.html', title: '关于本站', active: '', body: colophon },
    { path: '404.html', title: '页面不存在', active: '', body: `${pageTitle('页面不存在')}<p>请检查链接，或<a href="index.html">返回首页</a>。</p>` }
  ];

  for (const project of projects) {
    const current = projectPath(project);
    const links = projectLinks(project);
    const work = project.contributions?.length
      ? `<ul>${project.contributions.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`
      : [project.problem, project.approach].filter(Boolean).map((item) => `<p>${esc(item)}</p>`).join('');
    const body = `<header class="page-heading"><h1>${esc(project.title)}${sample(project)}</h1><p>${esc(project.description)} ${esc(project.year)}</p></header>
      ${project.sample ? notice('示例项目，尚未实际实现。') : ''}
      <div class="prose">
        ${section('approach', '我负责的部分', `<p>${esc(project.role)}</p>${work}`)}
        ${section('tech', '用到的技术', `<p>${project.tags.map(esc).join(' · ')}</p>`)}
        ${section('results', '成果', `<p>${esc(project.result)}</p>${project.lessons ? `<p>${esc(project.lessons)}</p>` : ''}${links ? `<p>${links}</p>` : ''}`)}
      </div>`;
    pages.push({ path: current, title: project.title, active: 'projects', body, description: project.description });
  }

  posts.forEach((post, index) => {
    const current = postPath(post), rendered = renderMarkdown(post.body), next = posts[index + 1];
    const toc = rendered.headings.length ? `<ol class="toc">${rendered.headings.map((heading) => `<li><a href="#${heading.id}">${esc(heading.title)}</a></li>`).join('')}</ol>` : '';
    const compactToc = toc ? `<details class="compact-toc"><summary>目录</summary>${toc}</details>` : '';
    const body = `<header class="article-header"><h1>${esc(post.title)}</h1><p class="article-meta"><time datetime="${post.date}">${post.date}</time>${post.sample ? ' · 示例文章' : ''}</p>${compactToc}</header><article class="prose article-body">${rendered.html}</article><nav class="article-pagination" aria-label="文章导航"><a href="${href(current, 'writing.html')}">全部文章</a>${next ? `<a href="${href(current, postPath(next))}">下一篇：${esc(next.title)} →</a>` : ''}</nav>`;
    pages.push({ path: current, title: post.title, active: post.category === '技术' ? 'technical' : 'essays', body, description: post.summary, article: { toc } });
  });
  return { shell, pages };
}
