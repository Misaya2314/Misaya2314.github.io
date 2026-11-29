import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory() ? files(path.join(directory, entry.name)) : path.join(directory, entry.name)))).flat();
}
const all = await files(root);
const pages = all.filter((file) => file.endsWith('.html'));
const contents = new Map(await Promise.all(pages.map(async (file) => [file, await readFile(file, 'utf8')])));
const errors = [];
let links = 0;
for (const [file, html] of contents) {
  const relative = path.relative(root, file);
  if (!html.includes('lang="zh-CN"') || !html.includes('name="viewport"')) errors.push(`Missing document metadata: ${relative}`);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) errors.push(`Duplicate IDs: ${relative}`);
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const value = match[1].replaceAll('&amp;', '&');
    if (/^(https?:|mailto:|data:)/.test(value)) continue;
    if (/^(javascript:|\/\/)/i.test(value)) { errors.push(`Unsafe URL: ${relative}`); continue; }
    if (value.startsWith('/')) errors.push(`Root-absolute URL breaks project Pages: ${relative}: ${value}`);
    const [pathnameAndQuery, fragment] = value.split('#');
    const pathname = decodeURIComponent(pathnameAndQuery.split('?')[0]);
    const target = pathname ? path.resolve(path.dirname(file), pathname) : file;
    const destination = path.relative(root, target);
    if (destination.startsWith('..') || path.isAbsolute(destination)) { errors.push(`Link outside dist: ${relative}: ${value}`); continue; }
    try { if (!(await stat(target)).isFile()) errors.push(`Not a file: ${relative}: ${value}`); }
    catch { errors.push(`Broken link: ${relative}: ${value}`); continue; }
    if (fragment && target.endsWith('.html')) {
      const targetHtml = contents.get(target) || '';
      if (!targetHtml.includes(`id="${fragment}"`)) errors.push(`Missing anchor: ${relative}: ${value}`);
    }
    links++;
  }
}
const feed = await readFile(path.join(root, 'feed.xml'), 'utf8');
if (!feed.startsWith('<?xml') || !feed.includes('<rss') || !feed.includes('<channel>') || !feed.trimEnd().endsWith('</channel></rss>')) {
  errors.push('RSS feed is missing its channel.');
}
const postFiles = await readdir(new URL('../content/posts/', import.meta.url));
const postCount = postFiles.filter((file) => file.endsWith('.md')).length;
if ([...feed.matchAll(/<item>/g)].length !== postCount) errors.push('RSS entry count differs from the article count.');
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Checked ${pages.length} HTML pages, ${links} local links/assets, unique anchors and RSS. All passed.`);
