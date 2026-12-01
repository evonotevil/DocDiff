// 2.0 QA 回归：真实 DOCX 编号解析链路 → 比较引擎（I1 自动编号配对）。node scripts/test-numbering-200.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as esbuild from 'esbuild';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cache', 'num200.mjs');
await esbuild.build({ stdin: { contents: "export { parseDocx } from './renderer/src/lib/docx'; export { diffDocsSec } from './renderer/src/lib/engine'; export { compareBlocks } from './renderer/src/lib/model';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
import { DOMParser } from '@xmldom/xmldom';
{
  const El = Object.getPrototypeOf(new DOMParser().parseFromString('<a><b/></a>', 'application/xml').documentElement);
  const nextEl = (n) => { while (n && n.nodeType !== 1) n = n.nextSibling; return n || null; };
  Object.defineProperty(El, 'firstElementChild', { get() { return nextEl(this.firstChild); } });
  Object.defineProperty(El, 'nextElementSibling', { get() { return nextEl(this.nextSibling); } });
  globalThis.DOMParser = DOMParser;
}
const M = await import('file://' + out);
const fx = path.join(root, '.cache', 'num-fixtures');
execFileSync('python3', [path.join(root, 'scripts/make-numbering-200.py'), fx]);
const load = async (n) => { const p = path.join(fx, n); const data = fs.readFileSync(p); return M.parseDocx({ path: p, name: n, ext: 'docx', size: data.length, mtime: 0, birthtime: 0, data: new Uint8Array(data) }); };
const O = { ignoreCase: false, ignoreWhitespace: true, precision: 'word', formatting: true, detectMoves: true };
const run = async (name) => { const [A, B] = await Promise.all([load(`${name}-A.docx`), load(`${name}-B.docx`)]); return M.diffDocsSec(M.compareBlocks(A), M.compareBlocks(B), O); };
for (const name of ['letter-dot', 'letter-paren', 'upper-dot', 'decimal']) {
  test(`QA I1 Word 自动编号 ${name}：同号改写配成一处整段改写`, async () => {
    const r = await run(name);
    const ch = r.changes.filter((c) => c.kind !== 'fmt');
    assert.equal(ch.length, 1, JSON.stringify(ch.map((c) => c.kind)));
    assert.equal(ch[0].kind, 'mod'); assert.equal(ch[0].desc?.k, 'rewrite');
  });
}
test('QA I1 无编号无关段落：一删一增', async () => { const r = await run('plain'); assert.deepEqual(r.changes.map((c) => c.kind).sort(), ['del', 'ins']); });
test('QA I1 同号但跨对齐区：不配对', async () => { const r = await run('cross'); assert.ok(!r.changes.some((c) => c.kind === 'mod'), JSON.stringify(r.changes.map((c) => c.kind))); });
// 2.0.0 QA 复测：多级编号的层级点不能丢
test('QA 复测 自动编号 1.11 对 11.1：不同号，一删一增', async () => { const r = await run('ml'); const ch = r.changes.filter((c) => c.kind !== 'fmt'); assert.ok(!ch.some((c) => c.kind === 'mod'), JSON.stringify(ch.map((c) => c.kind))); });
test('QA 复测 自动编号 1.11 对手写 1.11：同号配成一处', async () => { const r = await run('mixed'); const ch = r.changes.filter((c) => c.kind !== 'fmt'); assert.equal(ch.length, 1, JSON.stringify(ch.map((c) => c.kind))); assert.equal(ch[0].kind, 'mod'); });
