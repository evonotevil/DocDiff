// 设计规范检查（规范 5.0）：防止规范再长出“版本补丁”，并保证第 5 章和 Figma 组件页对得上。
// node scripts/check-standard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const md = fs.readFileSync(path.join(root, 'docs/design-standard.md'), 'utf8');
const fig = JSON.parse(fs.readFileSync(path.join(root, 'docs/figma-components.json'), 'utf8'));
const known = new Set([...fig.components, ...fig.codeOnly]);
const errs = [];
const lines = md.split('\n');
const recordAt = lines.findIndex((l) => /^## \d+ 版本记录/.test(l));
if (recordAt < 0) errs.push('找不到「版本记录」一章');

// 1. 正文（版本记录之前）的标题里不能有版本号；章节编号（## 3、### 5.2）除外
lines.slice(0, recordAt).forEach((l, i) => {
  if (!/^#{2,6} /.test(l)) return;
  const t = l.replace(/^#+ (\d+(\.\d+)? )?/, '');
  if (/\d+\.\d+(\.\d+)?/.test(t) || /（[^）]*(Figma|beta)[^）]*）/.test(t)) errs.push(`第 ${i + 1} 行：标题里有版本号 —— ${l.trim()}`);
});
// 2. 正文里不能有“（1.x.x）”这样的版本括注
lines.slice(0, recordAt).forEach((l, i) => {
  const m = l.match(/（[^（）]*(?<![\d.:-])(1\.(?:[6-9]|1\d)|[2-9]\.\d)(\.\d+)?(?![\d:%.])[^（）]*）/);
  if (m) errs.push(`第 ${i + 1} 行：正文里有版本括注 ${m[0]}`);
});
// 3. 章节编号连续：## 1 … ## 10
const chapters = lines.filter((l) => /^## \d+ /.test(l)).map((l) => +l.match(/^## (\d+)/)[1]);
chapters.forEach((n, i) => { if (n !== i + 1) errs.push(`章节编号不连续：第 ${i + 1} 章写成了 ${n}`); });
// 4. 第 5 章每个组件小节的名字都在 Figma 清单（或登记过的“只在代码里”）里；Figma 里每个组件都在规范里写到
const c5 = md.split(/^## 5 /m)[1]?.split(/^## 6 /m)[0] || '';
const heads = c5.split('\n').filter((l) => l.startsWith('#### '));
const named = new Set();
for (const h of heads) {
  const names = h.slice(5).match(/\b[A-Z][A-Za-z]+\b/g) || [];
  if (!names.length) continue; // 没有组件名的小节（如“模板 / 往来稿行”）
  for (const n of names) {
    named.add(n);
    if (!known.has(n)) errs.push(`第 5 章「${h.slice(5)}」：${n} 不在 Figma 组件清单里（docs/figma-components.json）`);
  }
}
for (const n of fig.components) {
  if (n.startsWith('illo/')) { if (!md.includes(n)) errs.push(`Figma 组件 ${n} 在规范里没写到`); continue; }
  if (!named.has(n) && !new RegExp(`\\b${n}\\b`).test(c5)) errs.push(`Figma 组件 ${n} 在第 5 章没有写到`);
}
if (errs.length) { console.error(`设计规范检查没通过（${errs.length} 处）：\n- ` + errs.join('\n- ')); process.exit(1); }
console.log(`设计规范检查通过：${chapters.length} 章，第 5 章 ${heads.length} 个组件小节，对上 Figma ${fig.components.length} 个组件`);
