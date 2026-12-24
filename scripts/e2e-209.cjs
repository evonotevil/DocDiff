// 2.0.9：R16 节日布置（章、一句修订、5 天、开关、装扮不掉）· 文件名走到工具栏（所有入口）· R22 从记录打开时放置区不动
// 用法：xvfb-run -a node scripts/e2e-209.cjs
const path = require('path'), os = require('os'), fs = require('fs');
const { _electron } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
let fail = 0; const ok = (k, v, i) => { if (!v) fail++; console.log(`${v ? 'ok  ' : 'FAIL'} ${k}${i !== undefined ? ' ' + JSON.stringify(i) : ''}`); };
const ROOT = path.join(__dirname, '..'), EL = path.join(ROOT, 'node_modules/electron/dist/electron');
const SHOT = path.join(ROOT, 'work/shots-209'); fs.mkdirSync(SHOT, { recursive: true });
const S = (f) => path.join(ROOT, 'renderer/public/samples', f);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fx-209-')); const cp = (a, n) => { const p = path.join(dir, n); fs.copyFileSync(a, p); return p; };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dd-209-'));
const errs = [];
const open = async (cfg, files = [], chrome = 'mac', lang = 'zh-CN') => { const app = await _electron.launch({ executablePath: EL, args: ['--no-sandbox', '--lang=' + lang, ROOT, ...files], env: { ...process.env, XDG_CONFIG_HOME: cfg, DD_CHROME: chrome } }); const win = await app.firstWindow(); win.on('pageerror', (e) => errs.push(e.message)); await win.setViewportSize({ width: 1440, height: 900 });
  await win.context().addInitScript(() => { const k = sessionStorage.getItem('fd'); if (!k) return; const O = Date, off = new O(k + 'T15:00:00').getTime() - O.now(); class F extends O { constructor(...a) { a.length ? super(...a) : super(O.now() + off); } static now() { return O.now() + off; } } window.Date = F; });
  await win.context().addInitScript(() => { // 记下过渡里出现过什么
    window.__log = { layer: 0, ghost: 0, names: [], spin: 0, filled: 0 }; window.__dur = [];
    const an = Element.prototype.animate; Element.prototype.animate = function (k, o) { if (this.matches('.enter-ghost')) __dur.push(['name', o.duration]); if (this.matches('.enter-layer')) __dur.push(['home', o.duration]); return an.call(this, k, o); };
    const start = () => new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType !== 1) continue; if (n.classList.contains('enter-layer')) { __log.layer++; continue; } if (n.classList.contains('enter-ghost')) { __log.ghost++; __log.names.push(n.textContent); } if (n.closest('.enter-layer')) continue; if (n.matches('.drops .spinner') || n.querySelector('.drops .spinner')) __log.spin++; if (n.matches('.drops .dz-file') || n.querySelector('.drops .dz-file')) __log.filled++; } }).observe(document.body, { childList: true, subtree: true });
    document.body ? start() : addEventListener('DOMContentLoaded', start); });
  return { app, win }; };
const at = async (w, day) => { await w.evaluate((d) => sessionStorage.setItem('fd', d), day); await w.reload(); await w.waitForSelector('.app.home', { timeout: 30000 }); await w.waitForTimeout(1200); };
const home = (w) => w.evaluate(() => ({ stamp: document.querySelector('.drops .fest-stamp')?.dataset.fest || '', bubble: document.querySelector('.home-peek .m-bubble.fest .sr-only')?.textContent || '', other: document.querySelector('.home-peek .m-bubble:not(.fest)')?.textContent || '', play: !!document.querySelector('.fest-stamp.play') }));
const log = (w) => w.evaluate(() => { const l = window.__log; window.__log = { layer: 0, ghost: 0, names: [], spin: 0, filled: 0 }; return l; });
const clean = (w) => w.evaluate(() => ({ left: document.querySelectorAll('.enter-layer, .enter-ghost').length, hidden: [...document.querySelectorAll('.tbar .filechip .name, .tbar .ver-chip .mid-name, .tbar .ver-chip .vv')].filter((e) => getComputedStyle(e).visibility === 'hidden').length, op: getComputedStyle(document.querySelector('.app.shell')).opacity }));
const back = async (w) => { await w.evaluate(() => [...document.querySelectorAll('.nav-item, .nav-foot button')].find((e) => /新建比较|New comparison/.test(e.textContent)).click()); await w.waitForSelector('.app.home'); await w.waitForTimeout(500); };
const drop = (w, i, f) => w.evaluate(async ([i, b64, name, full]) => { const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const file = new File([bin], name); const dt = new DataTransfer(); dt.items.add(file); const el = document.querySelectorAll('.drops .drop')[i]; for (const ty of ['dragenter', 'dragover', 'drop']) el.dispatchEvent(new DragEvent(ty, { bubbles: true, cancelable: true, dataTransfer: dt })); }, [i, fs.readFileSync(f).toString('base64'), path.basename(f), f]);

(async () => {
  const cfg = tmp(), L1 = cp(S('示例合同_v1.docx'), '软件服务协议-第一轮.docx'), L2 = cp(S('示例合同_v2.docx'), '软件服务协议-第二轮.docx');
  let { app, win } = await open(cfg, [L1, L2]);
  await win.waitForSelector('.rich-head', { timeout: 60000 }); await win.waitForTimeout(900);
  // ---- 节日 ----
  for (const [day, id, text] of [['2026-12-22', 'christmas', '离圣诞还有 3 天'], ['2026-12-25', 'christmas', '今天不加班，圣诞快乐'], ['2026-12-26', 'christmas', '礼物已拆'], ['2027-01-01', 'newYear', '2027，新年快乐'], ['2027-02-06', 'springFestival', '羊年大吉'], ['2027-02-20', 'lantern', '今晚团圆，元宵快乐'], ['2027-06-09', 'dragonBoat', '端午安康'], ['2027-09-15', 'midAutumn', '今晚的你：公司 → 家'], ['2027-10-31', 'halloween', '这里有鬼'], ['2038-02-04', 'springFestival', '马年大吉']]) {
    await at(win, day); const h = await home(win); ok(`${day}：章和话都对`, h.stamp === id && h.bubble === text, h); await win.screenshot({ path: path.join(SHOT, 'home-' + day + '.png') });
  }
  for (const day of ['2026-12-21', '2026-12-27', '2027-03-10']) { await at(win, day); const h = await home(win); ok(`${day}：和平常一样`, !h.stamp && !h.bubble, h); }
  await at(win, '2026-12-25'); await at(win, '2026-12-25'); ok('同一天第二次打开不再放动画', !(await home(win)).play);
  await win.waitForTimeout(5000); ok('气泡一直留着', (await home(win)).bubble !== '');
  const hat = () => win.evaluate(() => document.querySelector('.home-peek .mascot').innerHTML.length); const plain = await win.evaluate(() => 0);
  const h0 = await win.evaluate(() => document.querySelector('.home-peek .mascot svg').innerHTML); await win.evaluate(() => document.querySelector('.home-peek .peek-body').click()); await win.waitForTimeout(300);
  const h1 = await win.evaluate(() => document.querySelector('.home-peek .mascot svg').innerHTML), o = await home(win); ok('点一下对对：说别的话，圣诞帽还在', o.other !== '' && o.bubble === '' && /ff4b4b/i.test(h0) && /ff4b4b/i.test(h1), o.other);
  await win.waitForTimeout(4800); ok('说完回到节日那句', (await home(win)).bubble === '今天不加班，圣诞快乐');
  // 排版：气泡不压住说明文字、放好文件后不压按钮
  for (const w of [1440, 1100, 960, 860, 760]) { await win.setViewportSize({ width: w, height: 900 }); await win.waitForTimeout(400); const r = await win.evaluate(() => { const b = document.querySelector('.m-bubble.fest')?.getBoundingClientRect(), s = document.querySelector('.mod-sub.fmt'), h = document.querySelector('#mod-new-h').getBoundingClientRect(); const sr = s && getComputedStyle(s).display !== 'none' ? s.getBoundingClientRect() : h; return b && { b: Math.round(b.left), s: Math.round(Math.max(sr.right, h.right)) }; }); ok(`宽 ${w}：气泡不压左边的字`, r && r.b >= r.s, r); }
  await win.setViewportSize({ width: 1440, height: 900 });
  // 开关
  await win.evaluate(() => [...document.querySelectorAll('.home-top button')].pop().click()); await win.waitForSelector('.modal'); await win.waitForTimeout(400);
  const sw = await win.evaluate(() => { const e = document.querySelector('.modal [role=switch][aria-label="节日布置"]'); return e && e.getAttribute('aria-checked'); }); ok('设置里有「节日布置」，默认打开', sw === 'true'); await win.screenshot({ path: path.join(SHOT, 'settings.png') });
  await win.evaluate(() => document.querySelector('.modal [role=switch][aria-label="节日布置"]').click()); await win.keyboard.press('Escape'); await win.waitForTimeout(500);
  { const h = await home(win), t = await win.evaluate(() => document.querySelector('.home-peek .mascot svg').innerHTML); ok('关掉：马上恢复平常', !h.stamp && !h.bubble, h); await at(win, '2026-12-25'); const h2 = await home(win), t2 = await win.evaluate(() => document.querySelector('.home-peek .mascot svg').innerHTML); ok('重开也记得关着，帽子和祝福都没有', !h2.stamp && !h2.bubble && !/节日/.test(h2.other) && t2 !== h0, h2); }
  await win.evaluate(() => { const k = Object.keys(localStorage); return k; }); await win.evaluate(() => [...document.querySelectorAll('.home-top button')].pop().click()); await win.waitForSelector('.modal'); await win.waitForTimeout(300); await win.evaluate(() => { document.querySelector('.modal [role=switch][aria-label="节日布置"]').click(); document.querySelector('.modal [role=switch][aria-label="让对对出来走走"]').click(); }); await win.keyboard.press('Escape'); await win.waitForTimeout(400);
  { const h = await home(win); ok('只关对对：章还在，气泡没有', h.stamp === 'christmas' && !h.bubble, h); }
  await win.evaluate(() => [...document.querySelectorAll('.home-top button')].pop().click()); await win.waitForSelector('.modal'); await win.waitForTimeout(300); await win.evaluate(() => document.querySelector('.modal [role=switch][aria-label="让对对出来走走"]').click()); await win.keyboard.press('Escape'); await win.waitForTimeout(400);
  await win.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await win.waitForTimeout(300); await win.screenshot({ path: path.join(SHOT, 'home-dark.png') }); await win.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  // ---- 过渡 ----
  await log(win); await win.evaluate(() => document.querySelector('.rec-row .row-open').click()); await win.waitForSelector('.app.shell .rich-head', { timeout: 30000 }); await win.waitForTimeout(700);
  let l = await log(win), c = await clean(win); ok('最近比较打开：两个文件名走上去', l.layer === 1 && l.ghost === 2 && /第一轮/.test(l.names[0]) && /第二轮/.test(l.names[1]), l); ok('R22 放置区没有转圈，也没先放上文件', l.spin === 0 && l.filled === 0, l); ok('放完不留东西', c.left === 0 && c.hidden === 0 && c.op === '1', c);
  // 存为往来稿 → 从往来稿打开
  await back(win); await win.evaluate(() => { document.querySelector('.rec-row .btn.icon').click(); }); await win.waitForTimeout(300); await win.evaluate(() => [...document.querySelectorAll('.menu-item')].find((e) => /存为往来稿/.test(e.textContent)).click()); await win.waitForSelector('.save-th', { timeout: 5000 }); ok('R23 首页「…」里的「存为往来稿」会弹出弹窗', true); await win.evaluate(() => [...document.querySelectorAll('.save-th .btn')].find((e) => e.textContent.trim() === '存为往来稿').click()); await win.waitForTimeout(1800);
  await win.evaluate(() => document.querySelector('#tab-threads').click()); await win.waitForTimeout(300); await log(win); await win.evaluate(() => document.querySelector('.rec-row .row-open').click()); await win.waitForSelector('.ver-chip', { timeout: 30000 }); await win.waitForTimeout(700);
  l = await log(win); c = await clean(win); ok('往来稿打开：名称和 V1 → V2 走上去', l.ghost === 2 && /V1 → V2/.test(l.names[1]) && l.spin === 0 && l.filled === 0, l); ok('放完不留东西', c.left === 0 && c.hidden === 0 && c.op === '1', c);
  // 开始比较
  await back(win); await win.evaluate(() => [...document.querySelectorAll('.mod-new .btn.sm')].find((e) => /清空重选/.test(e.textContent))?.click()); await win.waitForTimeout(300); await drop(win, 0, L1); await win.waitForTimeout(700); await drop(win, 1, L2); await win.waitForSelector('.new-cta .btn:not([disabled])'); await win.waitForTimeout(500); await win.screenshot({ path: path.join(SHOT, 'home-filled.png') });
  await log(win); await win.evaluate(() => document.querySelector('.new-cta .btn').click()); const early = await win.evaluate(() => { const e = document.elementFromPoint(100, 100); return !e.closest('.enter-layer'); }); await win.waitForSelector('.app.shell'); await win.waitForTimeout(800);
  l = await log(win); c = await clean(win); ok('开始比较：两个文件名走上去', l.layer === 1 && l.ghost === 2, l); ok('过渡时鼠标不被挡住', early); { const d = await win.evaluate(() => window.__dur.slice(-3)); ok('时长：首页 100、文件名 220 毫秒', JSON.stringify(d.map((x) => Math.round(x[1])).sort((a, b) => a - b)) === '[100,220,220]', d); } ok('放完不留东西', c.left === 0 && c.hidden === 0 && c.op === '1', c);
  // 走到一半就回首页
  await back(win); await win.evaluate(() => document.querySelector('.new-cta .btn')?.click()); await win.waitForTimeout(60); await win.evaluate(() => [...document.querySelectorAll('.nav-item, .nav-foot button')].find((e) => /新建比较/.test(e.textContent))?.click()); await win.waitForTimeout(600); ok('走到一半回首页：没有残留', await win.evaluate(() => !document.querySelector('.enter-layer, .enter-ghost')));
  // 模板：弹窗里的两个名字走上去，之后自动成为往来稿
  await win.evaluate(() => document.querySelector('#tab-tpl').click()); await win.waitForTimeout(300);
  const T = cp(S('示例合同_v1.docx'), '标准服务协议.docx'), T2 = path.join(dir, '对方改稿.docx'); fs.copyFileSync(S('示例合同_v2.docx'), T2);
  const pickNext = (p) => app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, p);
  await pickNext(T); await win.evaluate(() => [...document.querySelectorAll('.rec-card .btn')].find((e) => /新建模板/.test(e.textContent)).click()); await win.waitForSelector('.rec-card .lib-row', { timeout: 15000 }); await win.waitForTimeout(400);
  await win.evaluate(() => (document.querySelector('.rec-card .lib-row .row-open') || [...document.querySelectorAll('.rec-card .lib-row .btn')].find((e) => /比较/.test(e.textContent))).click()); await win.waitForSelector('.tpl-dlg'); await pickNext(T2); await win.evaluate(() => document.querySelector('.tpl-dlg .pair-row.pick').click()); await win.waitForSelector('.tpl-dlg .btn.primary:not([disabled])', { timeout: 15000 }); await win.waitForTimeout(300); await win.screenshot({ path: path.join(SHOT, 'tpl-dialog.png') });
  await log(win); await win.evaluate(() => document.querySelector('.tpl-dlg .btn.primary').click()); await win.waitForSelector('.app.shell', { timeout: 30000 }); await win.waitForTimeout(250);
  l = await log(win); ok('模板打开：两个文件名从弹窗走上去，放置区不转圈', l.layer === 1 && l.ghost === 2 && /标准服务协议/.test(l.names[0]) && /对方改稿/.test(l.names[1]) && l.spin === 0, l);
  await win.waitForSelector('.ver-chip', { timeout: 15000 }); await win.waitForTimeout(500); c = await clean(win); ok('之后自动成为往来稿，没有残留', c.left === 0 && c.hidden === 0 && c.op === '1', c); await back(win);
  // 减少动态效果
  await win.emulateMedia({ reducedMotion: 'reduce' }); await win.evaluate(() => document.querySelector('#tab-recent').click()); await win.waitForTimeout(300); await log(win); await win.evaluate(() => document.querySelector('.rec-row .row-open').click()); await win.waitForSelector('.app.shell'); await win.waitForTimeout(300); l = await log(win); ok('减少动态效果：直接切换', l.layer === 0 && l.ghost === 0, l);
  await app.close();
  // Windows 外框 + 英文
  ({ app, win } = await open(tmp(), [], 'custom', 'en-US')); await at(win, '2026-12-25'); { const h = await home(win); ok('英文：Merry Christmas', h.stamp === 'christmas' && h.bubble === 'Merry Christmas', h); await win.screenshot({ path: path.join(SHOT, 'home-win-en.png') });
    for (const w of [1100, 860]) { await win.setViewportSize({ width: w, height: 800 }); await win.waitForTimeout(400); const r = await win.evaluate(() => { const b = document.querySelector('.m-bubble.fest')?.getBoundingClientRect(), s = document.querySelector('.mod-sub.fmt'); return b && s && { b: Math.round(b.left), s: getComputedStyle(s).display === 'none' ? 0 : Math.round(s.getBoundingClientRect().right) }; }); ok(`英文宽 ${w}：不重叠`, r && r.b >= r.s, r); }
    await win.setViewportSize({ width: 1440, height: 900 }); await log(win); await win.evaluate(() => [...document.querySelectorAll('.mod-new .btn.sm')].find((e) => /sample/i.test(e.textContent)).click()); await win.waitForSelector('.app.shell', { timeout: 30000 }); await win.waitForTimeout(700); const l2 = await log(win), c2 = await clean(win); ok('示例合同：只淡入，放置区不转圈', l2.layer === 1 && l2.ghost === 0 && l2.spin === 0 && c2.left === 0, { ...l2, ...c2 }); }
  await app.close();
  ok('页面没有报错', !errs.length, errs.slice(0, 3));
  console.log(fail ? `\n${fail} 项没过` : '\n全部通过'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
