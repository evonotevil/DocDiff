// 2.0.8：R15 文件名不重复 · R17 工具栏先压文件名 · R18 各模式标题行（含合并、图像单栏）· R19 首页小修 · R20 名字去空括号 · R21 页眉块
// 用法：xvfb-run -a node scripts/e2e-208.cjs
const path = require('path'), os = require('os'), fs = require('fs');
const { _electron } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
let fail = 0; const ok = (k, v, i) => { if (!v) fail++; console.log(`${v ? 'ok  ' : 'FAIL'} ${k}${i !== undefined ? ' ' + JSON.stringify(i) : ''}`); };
const ROOT = path.join(__dirname, '..'), EL = path.join(ROOT, 'node_modules/electron/dist/electron');
const SHOT = path.join(ROOT, 'work/shots-208'); fs.mkdirSync(SHOT, { recursive: true });
const S = (f) => path.join(ROOT, 'renderer/public/samples', f), FX = (f) => path.join(ROOT, 'work/fx', f), RV = (f) => path.join(ROOT, 'work/review-fixtures', f);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-208-')); const cp = (a, n) => { const p = path.join(dir, n); fs.copyFileSync(a, p); return p; };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dd-208-'));
const launch = (cfg, files = [], chrome = 'mac', lang = 'zh-CN') => _electron.launch({ executablePath: EL, args: ['--no-sandbox', '--lang=' + lang, ROOT, ...files], env: { ...process.env, XDG_CONFIG_HOME: cfg, DD_CHROME: chrome } });
const shot = (w, n) => w.screenshot({ path: path.join(SHOT, n + '.png') });
const errs = [];
const open = async (cfg, files, chrome, lang) => { const app = await launch(cfg, files, chrome, lang); const win = await app.firstWindow(); win.on('pageerror', (e) => errs.push(e.message)); await win.setViewportSize({ width: 1440, height: 900 }); return { app, win }; };
const nav = async (w, i, ms = 700) => { await w.evaluate((i) => document.querySelectorAll('.nav-list .nav-item')[i].click(), i); await w.waitForTimeout(ms); };
const seg = async (w, tx) => { const r = await w.evaluate((x) => { const b = [...document.querySelectorAll('.ch .seg button')].find((e) => e.textContent.trim() === x); b?.click(); return !!b; }, tx); await w.waitForTimeout(500); return r; };
const heads = (w) => w.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const root = document.querySelector('.rich-head') || document.querySelector('.ch');
  return { text: [...root.querySelectorAll('.side-head')].filter(vis).map((e) => [...e.childNodes].filter((n) => !(n.classList && n.classList.contains('sr-only'))).map((n) => n.textContent).join('|')), x: [...root.querySelectorAll('.side-head')].filter(vis).map((e) => Math.round(e.getBoundingClientRect().left)), badges: root.querySelectorAll('.badge').length, title: root.querySelector('.t')?.innerText || '', bars: [...root.querySelectorAll('.side-head > i')].map((e) => getComputedStyle(e).backgroundColor), over: root.scrollWidth > root.clientWidth + 1 }; });
const tbar = (w) => w.evaluate(() => { const t = document.querySelector('.tbar'), lbl = (s) => { const e = t.querySelector(s + ' .lbl'); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }; const room = t.getBoundingClientRect().right - parseFloat(getComputedStyle(t).paddingRight); return { level: t.dataset.level, cap: getComputedStyle(t).getPropertyValue('--chip-cap'), draft: lbl('.tb-start'), exp: lbl('.tb-export'), copy: lbl('.tb-copy'), over: Math.max(...[...t.children].map((c) => c.getBoundingClientRect().right)) > room + 1, chips: [...t.querySelectorAll('.filechip')].map((c) => Math.round(c.getBoundingClientRect().width)), who: t.querySelectorAll('.who').length }; });

(async () => {
  const cfg = tmp();
  const L1 = cp(S('示例合同_v1.docx'), '采购合同（我方初稿 2026 年 12 月 10 日修订）.docx'), L2 = cp(S('示例合同_v2.docx'), '采购合同（对方回传 2026 年 12 月 14 日修订）.docx');
  let { app, win } = await open(cfg, [L1, L2]);
  await win.waitForSelector('.rich-head', { timeout: 60000 }); await win.waitForTimeout(1200);
  // R15
  let h = await heads(win); ok('R15 富文本：栏标题只写原始 / 修改后，没有类型标签', h.text.join() === '原始文档,修改后文档' && h.badges === 0, h);
  let t = await tbar(win); ok('R15 文件片不再写「原始 / 修改后」', t.who === 0 && t.chips.length === 2, t);
  ok('R15 读屏和悬停仍能知道是哪一份', await win.evaluate(() => { const c = document.querySelectorAll('.filechip'); return /原始文档/.test(c[0].getAttribute('aria-label')) && /修改后文档/.test(c[1].getAttribute('aria-label')); }));
  await shot(win, 'rich');
  // R21
  const hd = await win.evaluate(() => { const c = document.querySelector('.rich .cell.sec-s.first'); return c && Math.round(c.getBoundingClientRect().height); }); ok('R21 单行页眉纸片不超过 72 高', hd && hd <= 72, hd);
  // R18 纯文本
  await nav(win, 1); await seg(win, '并排'); h = await heads(win);
  const px = await win.evaluate(() => { const c = document.querySelector('.code .crow').querySelectorAll('.ct'); return [...c].map((e) => Math.round(e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft))); });
  ok('R18 纯文本并排：两个标题各对到自己那一栏的正文', h.text.join() === '原始文档,修改后文档' && Math.abs(h.x[0] - px[0]) <= 2 && Math.abs(h.x[1] - px[1]) <= 3, { x: h.x, px }); await shot(win, 'plain-split');
  ok('有「合并」', await seg(win, '合并')); h = await heads(win); const bar = await win.evaluate(() => ['del', 'ins'].map((k) => (getComputedStyle(document.querySelector('.code .cside.' + k)).boxShadow.match(/rgba?\([^)]+\)/) || [''])[0]));
  ok('R18 纯文本合并：写成图例，色条和正文左侧同色', h.text.length === 2 && h.bars.length === 2 && h.bars[0] === bar[0] && h.bars[1] === bar[1] && h.x[1] - h.x[0] < 160, { h, bar }); await shot(win, 'plain-unified');
  await win.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await win.waitForTimeout(300); await shot(win, 'plain-unified-dark'); await win.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')); await seg(win, '并排');
  // R18 图像
  await nav(win, 3, 1500); await win.waitForSelector('.pagepair .pimg img', { timeout: 60000 }); await win.waitForTimeout(500); await seg(win, '并排'); h = await heads(win);
  const ix = await win.evaluate(() => [...document.querySelector('.pp-split').querySelectorAll('.pimg')].map((e) => Math.round(e.getBoundingClientRect().left)));
  ok('R18 图像并排：左右有标题，和页面左边对齐', h.text.join() === '原始文档,修改后文档' && Math.abs(h.x[0] - ix[0]) <= 4 && Math.abs(h.x[1] - ix[1]) <= 4, { x: h.x, ix }); await shot(win, 'img-split');
  for (const [k, re] of [['差异', /叠在一起/], ['滑块', /左边是原始文档，右边是修改后文档/], ['淡化', /^$/]]) { await seg(win, k); h = await heads(win); ok(`R18 图像${k}：不再写成两栏`, re.test(h.title) && !h.text.length, h.title); await shot(win, 'img-' + k); }
  await seg(win, '并排');
  // 窄窗口：不重叠
  for (const w of [1181, 960]) { await win.setViewportSize({ width: w, height: 800 }); for (const m of [1, 3]) { await nav(win, m, 700); const o = await win.evaluate(() => { const c = document.querySelector('.ch.two'); if (!c) return null; const l = [...c.querySelectorAll('.side-head,.ch-both,.seg,.switch,.sel')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).sort((a, b) => a.left - b.left); let bad = 0; for (let i = 1; i < l.length; i++) if (l[i].left < l[i - 1].right - 1) bad++; return { bad, right: Math.round(c.getBoundingClientRect().right - Math.max(...l.map((r) => r.right))) }; }); ok(`R18 窗口 ${w} ${m === 1 ? '纯文本' : '图像'}：标题和选项不重叠、不出界`, o && !o.bad && o.right >= 0, o); await shot(win, `narrow-${w}-${m}`); } }
  await win.setViewportSize({ width: 1440, height: 900 });
  // R18 修订审阅
  await nav(win, 2); await win.evaluate(() => [...document.querySelectorAll('.reviewer-ask .btn')].find((b) => /好的/.test(b.textContent))?.click()); await win.waitForTimeout(500);
  h = await heads(win); ok('R18 修订审阅：写「修改后文档」', h.text.join() === '修改后文档', h.text);
  // R17
  for (const w of [1286, 1440, 1600, 1920]) { await win.setViewportSize({ width: w, height: 860 }); await win.waitForTimeout(350); t = await tbar(win); ok(`R17 审阅 ${w}：不溢出${w >= 1440 ? '，「生成审阅稿」「导出」有字' : ''}`, !t.over && !t.cut && (w < 1440 || (t.draft && t.exp)), t); if (w === 1440) await shot(win, 'review-1440'); }
  await app.close();
  for (const c of ['custom', 'overlay']) { ({ app, win } = await open(tmp(), [L1, L2], c)); await win.waitForSelector('.rich-head', { timeout: 60000 }); await win.waitForTimeout(800); await nav(win, 2); for (const w of [1286, 1440, 1600]) { await win.setViewportSize({ width: w, height: 860 }); await win.waitForTimeout(350); t = await tbar(win); ok(`R17 Windows（${c}）审阅 ${w}：不压窗口按钮${w >= 1440 ? '，「生成审阅稿」有字' : ''}`, !t.over && !t.cut && (w < 1440 || t.draft), t); if (w === 1440) await shot(win, 'review-1440-' + c); } await app.close(); }

  // 往来稿
  const V1 = cp(RV('neg-V1.docx'), '采购合同-我方初稿.docx'), V2 = cp(RV('neg-V2.docx'), '采购合同-对方回传1214.docx'), c2 = tmp();
  ({ app, win } = await open(c2, [V1, V2])); await win.waitForSelector('.rich-head', { timeout: 60000 }); await win.waitForTimeout(900);
  await win.click('.filechip'); await win.waitForTimeout(250); await win.evaluate(() => [...document.querySelectorAll('.menu-item')].find((x) => /存为往来稿/.test(x.textContent)).click()); await win.waitForSelector('.save-th'); await win.evaluate(() => document.querySelector('.save-th .acts .btn.primary').click()); await win.waitForSelector('.ver-chip'); await win.waitForTimeout(900);
  h = await heads(win); ok('R15 往来稿：栏标题写版本号 + 类型 + 文件名', /^V1\|DOCX\|采购合同-我方初稿\.docx$/.test(h.text[0]) && /^V2\|DOCX\|采购合同-对方回传1214\.docx$/.test(h.text[1]), h.text); await shot(win, 'thread-rich');
  await nav(win, 1); await seg(win, '合并'); h = await heads(win); ok('R18 往来稿 · 合并：图例写版本和文件名，不出界', h.text.length === 2 && /V1/.test(h.text[0]) && /V2/.test(h.text[1]) && !h.over, h.text); await shot(win, 'thread-unified'); await seg(win, '并排'); await shot(win, 'thread-split');
  await nav(win, 3, 1500); await win.waitForSelector('.pagepair', { timeout: 60000 }); await seg(win, '滑块'); h = await heads(win); ok('R18 往来稿 · 滑块：写 V1 / V2', /左边是 V1，右边是 V2/.test(h.title), h.title); await seg(win, '并排');
  await app.close();
  ({ app, win } = await open(c2)); await win.waitForTimeout(1200); await win.evaluate(() => document.querySelector('#tab-threads').click()); await win.waitForTimeout(400);
  ok('R19 没开始审的往来稿写「未开始」', /未开始/.test(await win.evaluate(() => document.querySelector('.rec-row .rc-st')?.innerText || '')), await win.evaluate(() => document.querySelector('.rec-row .rc-st')?.innerText)); await app.close();

  // 首页
  const c3 = tmp(); ({ app, win } = await open(c3)); await win.waitForTimeout(1500);
  const cta = () => win.evaluate(() => { const b = document.querySelector('.new-cta .btn'), s = getComputedStyle(b), L = (c) => { const m = c.match(/[\d.]+/g).map(Number), f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); }; const a = L(s.color), c = L(s.backgroundColor); return { tx: b.innerText.trim(), dis: b.disabled, h: Math.round(b.getBoundingClientRect().height), cr: +((Math.max(a, c) + .05) / (Math.min(a, c) + .05)).toFixed(2) }; });
  const sample = () => win.evaluate(() => [...document.querySelectorAll('.mod-new .btn')].some((b) => /示例合同/.test(b.textContent)));
  let b = await cta(); ok('R19 空着：写「还差 2 份文档」，对比度 ≥ 4.5', b.tx === '还差 2 份文档' && b.dis && b.cr >= 4.5, b); const h0 = b.h; ok('R19 没有记录：示例按钮在', await sample()); await shot(win, 'home-empty');
  const pick = (i, f) => win.evaluate(async ([i, b64, name, full]) => { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const file = new File([bin], name); try { Object.defineProperty(file, 'path', { value: full }); } catch {} const dt = new DataTransfer(); dt.items.add(file); const el = document.querySelectorAll('.drops .drop')[i]; for (const ty of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new DragEvent(ty, { bubbles: true, cancelable: true, dataTransfer: dt })); }, [i, fs.readFileSync(f).toString('base64'), path.basename(f), f]);
  await pick(0, FX('c1.docx')); await win.waitForTimeout(900); b = await cta(); ok('R19 放一份：写「还差 1 份文档」', b.tx === '还差 1 份文档' && b.h === h0, b);
  await pick(1, FX('c2.docx')); await win.waitForTimeout(900); b = await cta(); ok('R19 放齐：绿色「开始比较」，高度不变', b.tx === '开始比较' && !b.dis && b.h === h0, b); await shot(win, 'home-ready'); await app.close();
  for (const [a, z] of [['保密协议（我方稿）.docx', '保密协议（对方修订）.docx'], ['采购框架协议（2026 版）.docx', '采购框架协议的对方回传稿第二次修订.docx']]) { ({ app, win } = await open(c3, [cp(FX('c1.docx'), a), cp(FX('c2.docx'), z)])); await win.waitForSelector('.tb-pos', { timeout: 60000 }); await win.waitForTimeout(500); await app.close(); }
  ({ app, win } = await open(c3)); await win.waitForTimeout(1500);
  ok('R19 有记录：示例按钮收起', !(await sample())); await win.evaluate(() => [...document.querySelectorAll('.home-top .btn')].find((x) => /帮助/.test(x.textContent)).click()); await win.waitForTimeout(300); ok('R19 帮助菜单里有', await win.evaluate(() => [...document.querySelectorAll('.menu-item')].some((x) => /用示例合同试一下/.test(x.textContent)))); await shot(win, 'home-help'); await win.keyboard.press('Escape');
  const rows = await win.evaluate(() => [...document.querySelectorAll('.rec-row')].map((r) => ({ name: r.querySelector('.rc-name').innerText.replace(/\s+/g, ' '), cut: [...r.querySelectorAll('.mn-h')].some((e) => e.scrollWidth > e.clientWidth + 1), right: Math.round(r.querySelector('.rc-name').getBoundingClientRect().right), time: Math.round(r.querySelector('.rc-time').getBoundingClientRect().left), ver: !!r.querySelector('.rc-ver') })));
  const lng = rows.find((r) => /采购框架/.test(r.name)), br = rows.find((r) => /保密/.test(r.name));
  ok('R19 两份名字不同：占用空着的版本列，不截断', lng && !lng.cut && !lng.ver && lng.right <= lng.time, lng); ok('R20 「保密协议（-）」→「保密协议」', br && br.name.trim() === '保密协议', br); ok('R19 时间列仍对齐', new Set(rows.map((r) => r.time)).size === 1);
  const tabc = await win.evaluate(() => { const e = document.querySelector('.mod-tabs .on'); const p = document.createElement('i'); p.style.color = 'var(--macaw-ink)'; document.body.appendChild(p); const r = getComputedStyle(e).color === getComputedStyle(p).color; p.remove(); return r; }); ok('R19 选中页签用 macaw-ink', tabc);
  await shot(win, 'home-records'); await win.setViewportSize({ width: 960, height: 700 }); await win.waitForTimeout(300); await shot(win, 'home-960');
  // 示例从帮助里能用
  await win.evaluate(() => [...document.querySelectorAll('.home-top .btn')].find((x) => /帮助/.test(x.textContent)).click()); await win.waitForTimeout(250); await win.evaluate(() => [...document.querySelectorAll('.menu-item')].find((x) => /用示例合同试一下/.test(x.textContent)).click()); await win.waitForSelector('.rich-head', { timeout: 30000 }); ok('帮助里点示例：能打开', true); await app.close();
  // 英文
  ({ app, win } = await open(tmp(), [L1, L2], 'mac', 'en-US')); await win.waitForSelector('.rich-head', { timeout: 60000 }); await win.waitForTimeout(700); h = await heads(win); ok('英文：Original / Revised', h.text.join() === 'Original,Revised', h.text); await nav(win, 3, 1500); await win.waitForSelector('.pagepair', { timeout: 60000 }); await seg(win, 'Slider'); h = await heads(win); ok('英文滑块说明不出界', /Left: Original/.test(h.title) && !h.over, h.title); await app.close();
  ok('没有 JS 报错', !errs.length, errs);
  console.log(fail ? `\n${fail} 项没过` : '\n全部通过'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
