#!/usr/bin/env node
// 2.0.2 设计系统：Figma 变量和代码 token 是否一致。
// docs/figma-variables.json 是从 Figma 导出的快照（每次改了 Figma 变量都要重新导出，方法见 docs/DESIGN-SYSTEM.md「同步」）。
// 比对 docs/design-tokens.json（代码唯一来源）：名字、浅色 / 深色值、数值。不一致就列出来并以 1 退出。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tok = JSON.parse(readFileSync(join(root, 'docs/design-tokens.json'), 'utf8'));
const fig = JSON.parse(readFileSync(join(root, 'docs/figma-variables.json'), 'utf8'));
const norm = (h) => { h = String(h).toLowerCase(); return /^#[0-9a-f]{8}$/.test(h) && h.endsWith('ff') ? h.slice(0, 7) : h; };
const code = new Map();
for (const t of tok.color.tokens) code.set(t.name, typeof t.value === 'string' ? { light: norm(t.value), dark: norm(t.value) } : { light: norm(t.value.light), dark: norm(t.value.dark) });
for (const g of ['spacing', 'radius', 'size', 'duration']) for (const t of tok[g].tokens) code.set(t.name, { value: parseFloat(t.value) });
const figMap = new Map(fig.variables.map((v) => [v.name, v.light ? { light: norm(v.light), dark: norm(v.dark) } : { value: v.value }]));
const errs = [];
for (const [k, v] of code) { const f = figMap.get(k); if (!f) { errs.push(`Figma 缺少变量 ${k}`); continue; } for (const p of Object.keys(v)) if (v[p] !== f[p]) errs.push(`${k}.${p}：代码 ${v[p]} ≠ Figma ${f[p]}`); }
for (const k of figMap.keys()) if (!code.has(k)) errs.push(`Figma 多出变量 ${k}（代码里没有）`);
if (errs.length) { console.error(`Figma 变量和代码 token 不一致（${errs.length} 处，Figma 快照 ${fig.exported}）：\n  ` + errs.join('\n  ')); process.exit(1); }
console.log(`Figma 变量与代码 token 一致（${code.size} 个，Figma 快照 ${fig.exported}）`);
