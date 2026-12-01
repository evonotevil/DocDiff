// 引擎回归测试：node scripts/test-engine.mjs
// 先用 esbuild 把 engine.ts 打成 ESM（引擎依赖 docx.ts / i18n.ts，都是纯逻辑），再跑 node:test。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, '.cache', 'engine.test.mjs');
fs.mkdirSync(path.dirname(out), { recursive: true });
await esbuild.build({
  entryPoints: [path.join(root, 'renderer/src/lib/engine.ts')],
  bundle: true, format: 'esm', platform: 'node', target: 'node20',
  outfile: out, logLevel: 'warning',
});
const E = await import(path.toFileURL ? path.toFileURL(out).href : 'file://' + out);
const { diffDocs, diffDocsSec, tokenize, linesToBlocks } = E;
// 1.6：条款锚点、风险摘要、决定指纹、区段、页码识别
const out2 = path.join(root, '.cache', 'insight.test.mjs');
await esbuild.build({
  entryPoints: [path.join(root, 'renderer/src/lib/insight.ts')],
  bundle: true, format: 'esm', platform: 'node', target: 'node20', outfile: out2, logLevel: 'warning',
});
const I = await import('file://' + out2);
const out3 = path.join(root, '.cache', 'model.test.mjs');
await esbuild.build({ entryPoints: [path.join(root, 'renderer/src/lib/model.ts')], bundle: true, format: 'esm', platform: 'node', target: 'node20', outfile: out3, logLevel: 'warning' });
const M = await import('file://' + out3);

// ---------- 构造块的小工具 ----------
const O = (x = {}) => ({
  ignoreCase: false, ignoreWhitespace: false, precision: 'word',
  formatting: true, detectMoves: true, ...x,
});
const p = (t, st = {}) => ({ kind: 'p', runs: [{ t, ...st }] });
const mix = (...rs) => ({ kind: 'p', runs: rs });
const h = (t, level = 1) => ({ kind: 'h', level, runs: [{ t }] });
const tr = (...cells) => ({ kind: 'tr', runs: [], cells: cells.map((c) => [{ t: c }]) });
const S = (a, b, o) => diffDocs(a, b, O(o)).stats;
const kinds = (a, b, o) => diffDocs(a, b, O(o)).rows.map((r) => r.kind);

// ---------- 1. 基本判等 ----------
test('完全相同的文档不产生任何变更', () => {
  const a = [p('第一段'), p('第二段')];
  const r = diffDocs(a, [p('第一段'), p('第二段')], O());
  assert.deepEqual(r.stats, { del: 0, ins: 0, mod: 0, fmt: 0, move: 0 });
  assert.deepEqual(r.rows.map((x) => x.kind), ['equal', 'equal']);
  assert.equal(r.changes.length, 0);
});

test('空文档对空文档', () => {
  const r = diffDocs([], [], O());
  assert.equal(r.rows.length, 0);
  assert.equal(r.changes.length, 0);
});

// ---------- 2. 增删 ----------
test('末尾新增一段记为 ins', () => {
  const s = S([p('甲')], [p('甲'), p('乙')]);
  assert.equal(s.ins, 1);
  assert.equal(s.del, 0);
});

test('删除一段记为 del', () => {
  const s = S([p('甲'), p('乙')], [p('甲')]);
  assert.equal(s.del, 1);
  assert.equal(s.ins, 0);
});

test('中间插入一段不会把后面的段落全部标成改动', () => {
  const a = [p('一'), p('二'), p('三')];
  const b = [p('一'), p('新插入的一段'), p('二'), p('三')];
  const r = diffDocs(a, b, O());
  assert.equal(r.stats.ins, 1);
  assert.equal(r.stats.mod, 0);
  assert.equal(r.rows.filter((x) => x.kind === 'equal').length, 3);
});

// ---------- 3. 段内修改 ----------
test('段内改词记为 mod，并且只圈出变化的那部分', () => {
  const r = diffDocs([p('合同金额为一百万元')], [p('合同金额为两百万元')], O());
  assert.equal(r.stats.mod, 1);
  assert.equal(r.rows.length, 1);
  assert.equal(r.rows[0].kind, 'modified');
  const c = r.changes[0];
  assert.equal(c.before, '一');
  assert.equal(c.after, '两');
});

test('英文按词切分，不会把一个单词切碎', () => {
  const toks = tokenize(p('the quick brown fox'), O()).filter((t) => !t.ws);
  assert.deepEqual(toks.map((t) => t.t), ['the', 'quick', 'brown', 'fox']);
});

test('中文逐字切分', () => {
  const toks = tokenize(p('合同金额'), O()).filter((t) => !t.ws);
  assert.deepEqual(toks.map((t) => t.t), ['合', '同', '金', '额']);
});

test('precision=char 下英文也逐字符切分', () => {
  const toks = tokenize(p('abc'), O({ precision: 'char' })).filter((t) => !t.ws);
  assert.deepEqual(toks.map((t) => t.t), ['a', 'b', 'c']);
});

// ---------- 4. 归一化选项 ----------
test('ignoreCase 打开后大小写差异不算变更', () => {
  assert.equal(S([p('Hello World')], [p('hello world')], { ignoreCase: true }).mod, 0);
  assert.ok(S([p('Hello World')], [p('hello world')], { ignoreCase: false }).mod > 0);
});

test('2.0 QA：一段换一段但毫不相似、也没有同条款号时，拆成删除 + 新增', () => {
  const r = diffDocs([p('原来这里写的是甲方负责运输')], [p('完全换了一句无关的话')], O());
  assert.equal(r.stats.mod, 0);
  assert.equal(r.stats.del, 1);
  assert.equal(r.stats.ins, 1);
});

test('未配对的段落按先删后增排序', () => {
  // 左边两段都被删，右边两段都是新增，且彼此不相似：删除应排在新增前面
  const a = [p('保密义务与竞业限制'), p('违约金计算方式'), p('共同的结尾段落在这里')];
  const b = [p('alpha bravo charlie'), p('delta echo foxtrot'), p('共同的结尾段落在这里')];
  const r = diffDocs(a, b, O({ detectMoves: false }));
  const seq = r.rows.map((x) => x.kind).filter((k) => k === 'removed' || k === 'added');
  assert.deepEqual(seq, ['removed', 'removed', 'added', 'added']);
});

test('大区段会触发降级并在结果里标记出来', () => {
  // 构造左右各 220 段互不相同的内容：220*220 = 48400 > 40000，必然走回退分支
  const mk = (side) => Array.from({ length: 220 }, (_, i) => p(`${side} 第 ${i} 条独有内容，用来把区段撑大`));
  const r = diffDocs(mk('左'), mk('右'), O({ mergeParas: true }));
  assert.ok(r.degraded, '应当报告降级');
  assert.equal(r.degraded.pairFallback, true);
  assert.ok(r.degraded.maxRegion > 40000);
});

test('正常大小的文档不报降级', () => {
  const r = diffDocs([p('甲'), p('乙')], [p('甲'), p('丙')], O({ mergeParas: true }));
  assert.equal(r.degraded, undefined);
});

test('normPunct 把全角标点视为等同', () => {
  assert.equal(S([p('甲方，乙方')], [p('甲方,乙方')], { normPunct: true }).mod, 0);
  assert.ok(S([p('甲方，乙方')], [p('甲方,乙方')], { normPunct: false }).mod > 0);
});

test('ignoreWhitespace 吃掉多余空格', () => {
  assert.equal(S([p('a  b')], [p('a b')], { ignoreWhitespace: true }).mod, 0);
});

// ---------- 5. 格式差异 ----------
test('只加粗不改字，记为 fmt 而不是 mod', () => {
  const r = diffDocs([p('重要条款')], [p('重要条款', { b: true })], O());
  assert.equal(r.stats.mod, 0);
  assert.equal(r.stats.del, 0);
  assert.equal(r.stats.ins, 0);
  assert.equal(r.stats.fmt, 1);
  assert.equal(r.rows[0].kind, 'format');
});

test('formatting 关闭时忽略纯格式差异', () => {
  const s = S([p('重要条款')], [p('重要条款', { b: true })], { formatting: false });
  assert.deepEqual(s, { del: 0, ins: 0, mod: 0, fmt: 0, move: 0 });
});

test('标题级别变化记为格式变化', () => {
  const r = diffDocs([h('第一章', 1)], [h('第一章', 2)], O());
  assert.equal(r.stats.fmt, 1);
  assert.deepEqual(r.rows[0].blockDesc, { k: 'kind', a: 'h1', b: 'h2' });
});

test('对齐方式变化记为格式变化', () => {
  const a = [{ kind: 'p', align: 'left', runs: [{ t: '居左的文字' }] }];
  const b = [{ kind: 'p', align: 'center', runs: [{ t: '居左的文字' }] }];
  assert.equal(diffDocs(a, b, O()).stats.fmt, 1);
});

test('图片内容变化能被识别', () => {
  const a = [mix({ t: '', img: 'hash-aaa' })];
  const b = [mix({ t: '', img: 'hash-bbb' })];
  const s = diffDocs(a, b, O()).stats;
  assert.ok(s.mod + s.del + s.ins > 0, '换了一张图应当产生变更');
});

// ---------- 6. 移动检测 ----------
test('整段移动记为 move，不是一删一增', () => {
  const long = '本条款约定双方的保密义务与违约责任';
  const a = [p(long), p('甲'), p('乙')];
  const b = [p('甲'), p('乙'), p(long)];
  const r = diffDocs(a, b, O({ detectMoves: true }));
  assert.equal(r.stats.move, 1);
  assert.equal(r.stats.del, 0);
  assert.equal(r.stats.ins, 0);
  assert.ok(r.rows.some((x) => x.kind === 'moved-from'));
  assert.ok(r.rows.some((x) => x.kind === 'moved-to'));
});

test('detectMoves 关闭时退化成一删一增', () => {
  const long = '本条款约定双方的保密义务与违约责任';
  const r = diffDocs([p(long), p('甲')], [p('甲'), p(long)], O({ detectMoves: false }));
  assert.equal(r.stats.move, 0);
  assert.equal(r.stats.del + r.stats.ins, 2);
});

test('太短的段落不参与移动检测，避免误判', () => {
  const r = diffDocs([p('是'), p('甲')], [p('甲'), p('是')], O({ detectMoves: true }));
  assert.equal(r.stats.move, 0);
});

// ---------- 7. 段落拆分 / 合并 ----------
test('一段拆成两段能被识别为段落拆分', () => {
  const whole = '前半部分讲的是付款方式，后半部分讲的是验收标准';
  const a = [p(whole)];
  const b = [p('前半部分讲的是付款方式，'), p('后半部分讲的是验收标准')];
  const r = diffDocs(a, b, O({ mergeParas: true }));
  const row = r.rows[0];
  assert.ok(row.bList && row.bList.length === 2, '应把右侧两段并入同一行');
  assert.equal(row.blockDesc.k, 'split');
});

test('两段合并成一段能被识别', () => {
  const whole = '前半部分讲的是付款方式，后半部分讲的是验收标准';
  const a = [p('前半部分讲的是付款方式，'), p('后半部分讲的是验收标准')];
  const b = [p(whole)];
  const r = diffDocs(a, b, O({ mergeParas: true }));
  const row = r.rows[0];
  assert.ok(row.aList && row.aList.length === 2, '应把左侧两段并入同一行');
});

test('mergeParas 关闭时不做拆分合并识别', () => {
  const whole = '前半部分讲的是付款方式，后半部分讲的是验收标准';
  const r = diffDocs([p(whole)], [p('前半部分讲的是付款方式，'), p('后半部分讲的是验收标准')], O({ mergeParas: false }));
  assert.ok(!r.rows.some((x) => x.bList && x.bList.length > 1));
});

// ---------- 8. 表格 ----------
test('表格单元格各自比较，不会串格', () => {
  const r = diffDocs([tr('姓名', '张三')], [tr('姓名', '李四')], O());
  assert.equal(r.rows.length, 1);
  assert.equal(r.stats.mod, 1);
  assert.equal(r.changes[0].before, '张三');
  assert.equal(r.changes[0].after, '李四');
});

// ---------- 9. 纯文本路径 ----------
test('linesToBlocks + diff 覆盖纯文本模式', () => {
  const a = linesToBlocks('第一行\n第二行\n第三行');
  const b = linesToBlocks('第一行\n改过的第二行\n第三行');
  const r = diffDocs(a, b, O({ formatting: false, keepEmpty: true }));
  assert.equal(r.rows.length, 3);
  assert.ok(r.stats.mod + r.stats.ins + r.stats.del > 0);
  assert.equal(r.rows[0].kind, 'equal');
  assert.equal(r.rows[2].kind, 'equal');
});

test('keepEmpty 控制空行是否参与比较', () => {
  const a = linesToBlocks('甲\n\n乙');
  const b = linesToBlocks('甲\n乙');
  assert.equal(diffDocs(a, b, O({ keepEmpty: false })).stats.del, 0);
  assert.ok(diffDocs(a, b, O({ keepEmpty: true })).stats.del > 0);
});

// ---------- 10. 变更编号 ----------
test('变更编号连续且与行内 token 对应', () => {
  const a = [p('一处改动在这里'), p('另一处改动在那里')];
  const b = [p('一处修改在这里'), p('另一处修改在那里')];
  const r = diffDocs(a, b, O());
  assert.deepEqual(r.changes.map((c) => c.id), [1, 2]);
  for (const row of r.rows) for (const cid of row.cids) assert.ok(r.changes.some((c) => c.id === cid));
});

test('同一段里的多处改动分别编号', () => {
  const r = diffDocs([p('甲方应当在十日内付款给乙方')], [p('甲方应当在三十日内转款给乙方')], O());
  assert.ok(r.changes.length >= 2, `期望至少两处变更，实得 ${r.changes.length}`);
  assert.equal(new Set(r.changes.map((c) => c.id)).size, r.changes.length);
});

// ---------- 11. 引擎输出必须与语言无关 ----------
test('引擎不再产出本地化文案，只产出结构化描述', () => {
  const a = [p('重要条款'), { kind: 'p', align: 'left', runs: [{ t: '一段文字' }] }];
  const b = [p('重要条款', { b: true, sz: 14 }), { kind: 'p', align: 'center', runs: [{ t: '一段文字' }] }];
  const r = diffDocs(a, b, O());
  const blob = JSON.stringify(r);
  assert.ok(!/[一-鿿]/.test(JSON.stringify(r.rows.map((x) => x.blockDesc))), 'blockDesc 里不应有中文');
  for (const c of r.changes) if (c.desc) assert.ok(!/[一-鿿]/.test(JSON.stringify(c.desc)), 'change.desc 里不应有中文');
  // 样式签名应当是可解析的机器格式
  const sigs = r.rows.flatMap((x) => x.merged.map((m) => m.fmt)).filter(Boolean);
  assert.ok(sigs.length > 0, '应当有样式差异');
  for (const sig of sigs) assert.match(sig, /^[a-z]/);
  assert.ok(blob.length > 0);
});

test('样式签名能稳定地分组相同的格式变化', () => {
  const a = [mix({ t: '前' }, { t: '中' }, { t: '后' })];
  const b = [mix({ t: '前', b: true }, { t: '中', b: true }, { t: '后' })];
  const r = diffDocs(a, b, O());
  const sigs = [...new Set(r.rows[0].merged.map((m) => m.fmt).filter(Boolean))];
  assert.deepEqual(sigs, ['b+'], '同一种格式变化应当是同一个签名');
  assert.equal(r.stats.fmt, 1, '相邻的同种格式变化应当合成一处');
});


// =================== 1.6 ===================
const sec = (b, s) => ({ ...b, sec: s });
const contractA = [
  h('软件服务协议'),
  p('本协议由甲方：星河科技有限公司与乙方：北辰数据服务有限公司于 2026 年 3 月 1 日签订。'),
  h('第一条 服务内容', 2),
  p('乙方提供技术支持服务，服务期限为十二个月。'),
  h('第二条 费用与支付', 2),
  p('服务总费用为人民币 120,000 元，甲方应在合同签订后 30 日内支付首期款项。'),
  tr('首期', '50%', '60,000'),
  h('第四条 违约责任', 2),
  p('违约金为合同总价的 10%。'),
  h('第五条 协议解除', 2),
  p('在收到书面通知后 15 日内未纠正的，另一方有权解除本协议。'),
  p('本协议见第 3 条的约定。'),
];
const contractB = [
  h('软件服务协议（修订版）'),
  p('本协议由甲方：星河科技有限公司与乙方：北辰数据服务有限公司于 2026 年 4 月 1 日签订。'),
  h('第一条 服务内容', 2),
  p('乙方提供技术支持服务，服务期限为二十四个月。'),
  h('第二条 费用与支付', 2),
  p('服务总费用为人民币 198,000 元，甲方应在合同签订后 15 日内支付首期款项。'),
  tr('首期', '50%', '99,000'),
  h('第四条 违约责任', 2),
  p('违约金为合同总价的 20%。'),
  p('乙方的累计赔偿责任上限为已支付费用的总额。'),
  h('第五条 协议解除', 2),
  p('在收到书面通知后 10 日内未纠正的，另一方有权解除本协议。'),
  p('本协议见第 5 条的约定。'),
];
const RISK_O = { money: true, date: true, keywords: I.DEFAULT_KEYWORDS };

test('中文数字解析', () => {
  assert.equal(I.parseZhNumber('十二'), 12);
  assert.equal(I.parseZhNumber('二十四'), 24);
  assert.equal(I.parseZhNumber('一百二十'), 120);
  assert.equal(I.parseZhNumber('三万五千'), 35000);
  assert.equal(I.parseZhNumber('两'), 2);
  assert.equal(I.parseZhNumber('abc'), null);
});

test('条款锚点：变更挂到所在条款，文档标题不算条款', () => {
  const r = diffDocs(contractA, contractB, O());
  const cm = I.clauseMap(r, contractA, contractB);
  const find = (s) => r.changes.find((c) => c.after.includes(s) || c.before.includes(s));
  assert.equal(cm.get(find('二十四').id), '第一条 服务内容');
  assert.equal(cm.get(find('198').id), '第二条 费用与支付');
  assert.equal(cm.get(find('99').id), '第二条 费用与支付', '表格行跟随前面的条款');
  assert.equal(cm.get(find('4').id), null, '标题之前的内容属于文档开头');
});

test('风险摘要：金额、比例、日期、期限、关键词，忽略条款编号', () => {
  const r = diffDocs(contractA, contractB, O());
  const risks = I.detectRisks(r, I.clauseMap(r, contractA, contractB), RISK_O);
  const by = (s) => { const c = r.changes.find((x) => x.after.trim() === s) || r.changes.find((x) => x.after.includes(s)); return risks.find((k) => k.cid === c.id); };
  const money = by('198');
  assert.equal(money.cat, 'money');
  assert.equal(money.detail.a, 120000); assert.equal(money.detail.b, 198000);
  assert.equal(money.detail.unit, '元');
  assert.ok(Math.abs(money.detail.pct - 0.65) < 1e-9);
  assert.equal(by('20').detail.k, 'percent');
  assert.deepEqual(by('20').kw, ['违约'], '违约责任条款里的比例变化同时命中关键词');
  const date = by('4');
  assert.equal(date.cat, 'date'); assert.equal(date.detail.months, 1);
  const term = by('二十四');
  assert.equal(term.cat, 'term'); assert.equal(term.detail.a, 12); assert.equal(term.detail.b, 24); assert.equal(term.detail.unit, '个月');
  const pay = by('15');
  assert.equal(pay.cat, 'term'); assert.equal(pay.detail.b - pay.detail.a, -15);
  assert.equal(by('99').cat, 'money', '表格里没有单位，但在费用条款里');
  const kw = by('赔偿');
  assert.equal(kw.cat, 'kw'); assert.deepEqual(kw.detail.words, ['违约', '赔偿', '责任上限'].filter((w) => kw.detail.words.includes(w)));
  assert.ok(kw.detail.words.includes('赔偿') && kw.detail.words.includes('责任上限'));
  assert.ok(!by('5') || by('5').cat === 'kw', '“第 3 条”→“第 5 条”是条款编号，不是金额（只可能因为所在条款命中关键词）');
  assert.equal(risks[0].cat, 'money', '金额排在最前');
});

test('风险摘要可以按类别关闭', () => {
  const r = diffDocs(contractA, contractB, O());
  const cm = I.clauseMap(r, contractA, contractB);
  const only = I.detectRisks(r, cm, { money: false, date: false, keywords: [] });
  assert.equal(only.length, 0);
  const kwOnly = I.detectRisks(r, cm, { money: false, date: false, keywords: ['解除'] });
  assert.ok(kwOnly.length >= 1 && kwOnly.every((k) => k.cat === 'kw'));
});

test('分区段比较：页眉和正文各自配对，下标仍指向全局', () => {
  const A = [sec(p('星河科技 · 软件服务协议'), 'header'), p('正文第一段'), p('正文第二段'), sec(p('[1] 税率按 6% 计算。'), 'footnote')];
  const B = [sec(p('星河科技 · 软件服务协议（修订版）'), 'header'), p('正文第一段'), p('正文第二段改了'), sec(p('[1] 税率按 9% 计算。'), 'footnote')];
  const r = diffDocsSec(A, B, O());
  assert.deepEqual(r.rows.map((x) => x.sec), ['header', 'body', 'body', 'footnote']);
  assert.deepEqual(r.changes.map((c) => c.sec), ['header', 'body', 'footnote']);
  assert.deepEqual(r.changes.map((c) => c.id), [1, 2, 3], '编号全局连续');
  assert.equal(r.rows[3].ai, 3); assert.equal(r.rows[3].bi, 3);
  for (const c of r.changes) assert.ok(r.rows[c.row].cids.includes(c.id), '变更指回自己的行');
  // 不同区段的同一句不会互相配成“移动”
  const A2 = [sec(p('保密条款适用于双方全部员工'), 'header'), p('其他')];
  const B2 = [p('其他'), p('保密条款适用于双方全部员工')];
  const r2 = diffDocsSec(A2, B2, O());
  assert.equal(r2.stats.move, 0);
});

test('决定指纹：编号整体错位后仍能认回同一处修订', () => {
  const a = [p('甲方应在十日内付款'), p('乙方提供服务')];
  const b = [p('甲方应在三十日内付款'), p('乙方提供优质服务')];
  const r1 = diffDocs(a, b, O());
  const r2 = diffDocs([p('新增的第一段'), ...a], [p('新增的第一段改了'), ...b], O());
  const f1 = I.changeFingerprints(r1.changes), f2 = I.changeFingerprints(r2.changes);
  const s2 = new Set(f2.values());
  for (const v of f1.values()) assert.ok(s2.has(v), `指纹 ${v} 应当仍然存在`);
});

test('页码行识别', () => {
  for (const s of ['第 3 页', '3', '3 / 12', 'Page 3 of 12', '- 3 -', '第  页', '']) assert.ok(M.isPageNumberText(s), s);
  for (const s of ['星河科技 · 软件服务协议', '第三条 保密', '2026 年度报告']) assert.ok(!M.isPageNumberText(s), s);
});

test('1.9.1 忽略引号样式：直引号和弯引号（包括词中间的撇号）', () => {
  const a = [p("The Company's \"Services\" start today")];
  const b = [p('The Company’s “Services” start today')];
  assert.equal(diffDocs(a, b, { ...O(), normQuotes: true }).changes.length, 0);
  assert.ok(diffDocs(a, b, { ...O(), normQuotes: false }).changes.length > 0);
  // 真正的文字修改照样报出来
  assert.ok(diffDocs([p("The Company's fee")], [p('The Supplier’s fee')], { ...O(), normQuotes: true }).changes.length > 0);
});

// ---------- 2.0 I1 条款配对 / F1 合并相邻差异 ----------
const endCtx = [p('第九条 其他事项以双方书面约定为准。'), p('（以下无正文）')];
test('2.0 I1 同号重写：条款号相同，相似度很低也配成一处修改', () => {
  const a = [p('甲方'), p('1.1 乙方应按月运送设备并及时回收周转包装。'), p('1.2 甲方支付服务费用。'), ...endCtx];
  const b = [p('甲方'), p('1.1 项目验收须由独立人员主持。评审环节应记录每个环节的时间、参与者与结论。评审发现的问题汇总后交由双方确认，确认完成后再归档评审材料。'), p('1.2 甲方支付服务费用。'), ...endCtx];
  const r = diffDocs(a, b, O());
  const row = r.rows.find((x) => x.ai === 1);
  assert.equal(row.kind, 'modified');
  assert.equal(row.bi, 1);
});
test('2.0 I1 同号但内容完全不同：仍配对，标整段改写，只算一处', () => {
  const a = [p('序言'), p('第三条 保密义务适用于全部商业信息。'), p('结尾'), ...endCtx];
  const b = [p('序言'), p('第三条 Payment shall be made within thirty days of invoice receipt by wire.'), p('结尾'), ...endCtx];
  const r = diffDocs(a, b, O());
  const row = r.rows.find((x) => x.ai === 1);
  assert.equal(row.kind, 'modified');
  assert.equal(row.rewrite, true);
  const ch = r.changes.filter((c) => c.row === r.rows.indexOf(row));
  assert.equal(ch.length, 1);
  assert.equal(ch[0].desc?.k, 'rewrite');
});
test('2.0 I1 无号短句扩写：较短一段大部分落在较长一段里就配对', () => {
  const a = [p('开头'), p('The supplier shall deliver the goods to the buyer on time.'), p('Another unrelated paragraph about warranties and liability caps here.'), ...endCtx];
  const b = [p('开头'), p('Subject to clause 4 and any agreed extensions, the supplier shall deliver the goods, together with all manuals, certificates, spare parts and packaging documentation reasonably requested in writing, to the buyer at the designated warehouse on time and in full, and shall notify the buyer of any expected delay without undue delay.'), p('Another unrelated paragraph about warranties and liability caps here.'), ...endCtx];
  const r = diffDocs(a, b, O());
  const row = r.rows.find((x) => x.ai === 1);
  assert.equal(row.kind, 'modified');
});
test('2.0 I1 两条都无号且无关：不配对', () => {
  const a = [p('开头'), p('苹果香蕉橘子葡萄西瓜'), p('A'), p('结尾一'), ...endCtx];
  const b = [p('开头'), p('火车飞机轮船汽车单车'), p('B'), p('结尾一'), ...endCtx];
  const r = diffDocs(a, b, O());
  assert.ok(r.rows.some((x) => x.kind === 'removed' && x.ai === 1));
  assert.ok(r.rows.some((x) => x.kind === 'added' && x.bi === 1));
});
test('2.0 F1 只隔空白的连续新增合成一处', () => {
  const r = diffDocs(linesToBlocks('讨论 Q3 预算'), linesToBlocks('讨论 Q3 预算与 Q4 规划'), O({ ignoreWhitespace: true }));
  assert.equal(r.changes.length, 1);
  assert.equal(r.changes[0].kind, 'ins');
  const r2 = diffDocs([p('甲 乙 丙')], [p('甲 新 乙 改 丙')], O({ ignoreWhitespace: true }));
  assert.equal(r2.changes.length, 2, '隔了字的不合并');
});

// ---------- 2.0 QA 回归 ----------
const sand = (x) => [p('Intro paragraph stays here.'), x, p('Closing paragraph stays here.')];
test('QA I1 无号无关的一删一增不配对', () => {
  const r = diffDocs(sand(p('Apples oranges apricots bananas peaches berries plums grapes.')), sand(p('Trains boats airplanes trucks cars helicopters carts wagons.')), O());
  assert.deepEqual(r.changes.map((c) => c.kind).sort(), ['del', 'ins']);
});
test('QA I1 同一自动编号、6 个词零共同词：配对并标整段改写', () => {
  const li = (t) => ({ kind: 'li', list: 'ol', marker: '3.', runs: [{ t }] });
  const r = diffDocs(sand(li('alpha beta gamma delta epsilon zeta')), sand(li('one two three four five six')), O());
  assert.equal(r.changes.length, 1); assert.equal(r.changes[0].desc?.k, 'rewrite');
});
test('QA I1 一删一增但同条款号仍配对', () => {
  const r = diffDocs(sand(p('1.1 甲方负责场地。')), sand(p('1.1 Supplier shall provide all venues and staff.')), O());
  assert.equal(r.changes.length, 1);
});
test('QA F1 修改 + 新增只隔空格不合并', () => {
  const r = diffDocs([p('Scope includes alpha alpha and remains in effect.')], [p('Scope includes alpha beta beta and remains in effect.')], O({ ignoreWhitespace: true }));
  assert.equal(r.changes.length, 2);
});
test('QA F1 保留的逗号隔开两处变化', () => {
  const r = diffDocs([p('Total 100,USD due.')], [p('Total 200,EUR due.')], O());
  assert.equal(r.changes.length, 2);
});
test('QA F1 中文整词替换仍是一处', () => {
  const r = diffDocs([p('服务期限为十二个月。')], [p('服务期限为二十四个月。')], O());
  assert.equal(r.changes.length, 1);
});
