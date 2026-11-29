import { readFile, readdir, mkdir, writeFile, cp, lstat, rm } from 'node:fs/promises';
import path from 'node:path';
import { createViews } from './views.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'dist');
const read = (name) => readFile(path.join(root, name), 'utf8');
const profile = JSON.parse(await read('content/profile.json'));
const projects = JSON.parse(await read('content/projects.json'));
const siteUrl = (process.env.SITE_URL || profile.siteUrl || '').replace(/\/$/, '');
const esc = (text = '') => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const posts = [];
const postPath = (post) => `posts/${post.slug}.html`;

for (const file of (await readdir(path.join(root, 'content/posts'))).filter((f) => f.endsWith('.md'))) {
  const raw = await read(`content/posts/${file}`);
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`Article front matter missing: ${file}`);
  const meta = Object.fromEntries(match[1].split(/\r?\n/).filter(Boolean).map((line) => {
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`Invalid front matter: ${file}`);
    return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  }));
  if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date) || !['技术', '随笔'].includes(meta.category)) throw new Error(`Invalid article fields: ${file}`);
  posts.push({ ...meta, slug: file.slice(0, -3), body: match[2].trim(), sample: meta.sample === 'true', tags: (meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean), minutes: Math.max(1, Math.ceil(match[2].length / 500)) });
}
posts.sort((a, b) => b.date.localeCompare(a.date));
for (const item of [...projects, ...posts]) if (!/^[a-z0-9-]+$/.test(item.slug)) throw new Error('Use lowercase ASCII slugs.');

function inline(text) {
  let result = esc(text);
  const code = [];
  result = result.replace(/`([^`]+)`/g, (_, value) => { code.push(`<code>${value}</code>`); return `\u0000${code.length - 1}\u0000`; });
  result = result.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_, title, url) => /^(https?:\/\/|mailto:)/i.test(url) ? `<a href="${url}" rel="noreferrer">${title}</a>` : title);
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return result.replace(/\u0000(\d+)\u0000/g, (_, i) => code[Number(i)]);
}

function markdown(source) {
  const lines = source.split(/\r?\n/);
  const result = [], headings = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith('```')) {
      const language = line.slice(3).trim() || 'text';
      const block = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) block.push(lines[i++]);
      if (i === lines.length) throw new Error('Unclosed code fence');
      result.push(`<div class="code-block"><div class="code-bar"><button type="button" data-copy-code aria-label="复制代码">复制代码</button></div><pre><code data-language="${esc(language)}">${esc(block.join('\n'))}</code></pre></div>`);
      i++; continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      const id = `section-${headings.length + 1}`;
      const level = Math.max(2, heading[1].length);
      headings.push({ id, title: heading[2], level });
      result.push(`<h${level} id="${id}">${inline(heading[2])}<a class="heading-anchor" href="#${id}" aria-label="链接到此段落">#</a></h${level}>`);
      i++; continue;
    }
    if (/^\|/.test(line) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] || '')) {
      const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(line); i += 2;
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(cells(lines[i++]));
      result.push(`<div class="table-scroll"><table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      result.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`); continue;
    }
    if (/^([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\d+\./.test(line), items = [];
      const pattern = ordered ? /^\d+\.\s+/ : /^[-*]\s+/;
      while (i < lines.length && pattern.test(lines[i])) items.push(lines[i++].replace(pattern, ''));
      result.push(`<${ordered ? 'ol' : 'ul'}>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    const paragraph = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>\s?|[-*]\s|\d+\.\s|\|)/.test(lines[i])) paragraph.push(lines[i++]);
    if (!paragraph.length) paragraph.push(lines[i++]);
    result.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  return { html: result.join('\n'), headings };
}

const views = createViews({ profile, projects, posts, siteUrl, renderMarkdown: markdown });
const { shell } = views;

// Rebuild only the verified generated-output directory, never source or a symlink.
if (path.relative(path.resolve(root), path.resolve(out)) !== 'dist') throw new Error('Unexpected output directory');
const previousOutput = await lstat(out).catch((error) => {
  if (error.code !== 'ENOENT') throw error;
  return null;
});
if (previousOutput?.isSymbolicLink()) throw new Error('Output directory must not be a symbolic link');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(path.join(root, 'public'), path.join(out, 'assets'), { recursive: true });
const pages = [];
async function page(current, title, active, body, extras = {}) {
  await mkdir(path.dirname(path.join(out, current)), { recursive: true });
  await writeFile(path.join(out, current), shell({ current, title, active, body, ...extras }));
  pages.push(current);
}
for (const view of views.pages) {
  await page(view.path, view.title, view.active, view.body, { description: view.description, article: view.article, lead: view.lead });
}

const rssLink = (target) => siteUrl ? `${siteUrl}/${target}` : target;
const xml = (text) => esc(text);
const feed = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${xml(profile.name)} 的${xml(profile.siteTitle)}</title><link>${xml(rssLink('index.html'))}</link><description>${xml(profile.description)}</description><language>zh-CN</language>${posts.map((post) => `<item><title>${xml(post.title)}</title><link>${xml(rssLink(postPath(post)))}</link><guid isPermaLink="false">personal-notebook:${xml(post.slug)}</guid><pubDate>${new Date(`${post.date}T00:00:00+08:00`).toUTCString()}</pubDate><category>${xml(post.category)}</category><description>${xml((post.sample ? '【示例文章】' : '') + post.summary)}</description></item>`).join('')}</channel></rss>`;
await writeFile(path.join(out, 'feed.xml'), feed);
await writeFile(path.join(out, '.nojekyll'), '');
await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
if (siteUrl) await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((p) => !['404.html', 'resume.html'].includes(p)).map((p) => `<url><loc>${xml(`${siteUrl}/${p}`)}</loc></url>`).join('')}</urlset>`);
console.log(`Built ${pages.length} pages, ${posts.length} articles, and ${projects.length} projects → dist/`);
