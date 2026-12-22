// 2.0.7：三种窗口外壳 × 四种宽度的对齐（规范第 3 章）· Windows 10 自己画的窗口按钮 · 日期写法 · 同名文件 · 快捷键表
// 云端没有 Windows：DD_CHROME=custom 走的是和 Win10 同一套代码和样式，窗口拖动 / 分屏 / 缩放要在实机上看。
// 用法：xvfb-run -a node scripts/e2e-207.cjs
const path = require('path'), os = require('os'), fs = require('fs');
const { _electron } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
let fail = 0; const ok = (k, v, i) => { if (!v) fail++; console.log(`${v ? 'ok  ' : 'FAIL'} ${k}${i !== undefined ? ' ' + JSON.stringify(i) : ''}`); };
const ROOT = path.join(__dirname, '..'), EL = path.join(ROOT, 'node_modules/electron/dist/electron'), SHOT = path.join(ROOT, 'work/anim'); fs.mkdirSync(SHOT, { recursive: true });
const S = (f) => path.join(ROOT, 'renderer/public/samples', f), FX = (f) => path.join(ROOT, 'work/fx', f);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dd-207-'));
const launch = async (chrome, cfg = tmp(), files = [], args = []) => { const app = await _electron.launch({ executablePath: EL, args: ['--no-sandbox', '--lang=zh-CN', ROOT, ...args, ...files], env: { ...process.env, XDG_CONFIG_HOME: cfg, ...(chrome ? { DD_CHROME: chrome } : {}) } }); const win = await app.firstWindow(); await win.waitForTimeout(1500); return { app, win }; };
const W = [960, 1286, 1750, 2560];
(async () => {
  // 1. 首页品牌行：左右都和卡片对齐；窄到要压窗口按钮时才让位
  for (const [name, chrome] of [['Windows 11', 'overlay'], ['Windows 10', 'custom'], ['macOS', 'mac'], ['系统标题栏（退路）', 'system']]) {
    const { app, win } = await launch(chrome === 'mac' ? 'overlay' : chrome);
    if (chrome === 'mac') await win.evaluate(() => { document.documentElement.dataset.platform = 'mac'; document.documentElement.dataset.chrome = 'mac'; });
    const got = await win.evaluate(() => document.documentElement.dataset.chrome); const out = [];
    let good = got === chrome;
    for (const w of W) {
      await win.setViewportSize({ width: w, height: 800 }); await win.waitForTimeout(150);
      const g = await win.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(); const c = q('.mod-new'), b = [...document.querySelectorAll('.home-top .btn')].pop().getBoundingClientRect(), m = q('.home-top .wordmark'); return { l: Math.round(m.left - c.left), r: Math.round(b.right - c.right), ml: m.left, br: innerWidth - b.right }; });
      const right = chrome === 'overlay' || chrome === 'custom' ? 150 : 0, left = chrome === 'mac' ? 92 : 0;
      const okL = g.l === 0 || (g.l > 0 && Math.abs(g.ml - left) <= 1), okR = g.r === 0 || (g.r < 0 && Math.abs(g.br - right) <= 1);
      if (!okL || !okR) good = false; out.push([w, g.l, g.r]);
    }
    ok(`对齐 ${name}：960 / 1286 / 1750 / 2560`, good, out);
    await app.close();
  }
  // 2. Windows 10 窗口按钮
  {
    const { app, win } = await launch('custom'); const errs = []; win.on('pageerror', (e) => errs.push(e.message));
    await win.setViewportSize({ width: 1430, height: 800 }); await win.waitForTimeout(200);
    const b = await win.evaluate(() => { const r = document.querySelector('.win-btns').getBoundingClientRect(); return { right: innerWidth - r.right, top: r.top, w: r.width, h: r.height, n: [...document.querySelectorAll('.wb')].map((x) => x.getAttribute('aria-label')), tab: [...document.querySelectorAll('.wb')].every((x) => x.tabIndex === -1), region: getComputedStyle(document.querySelector('.win-btns')).getPropertyValue('-webkit-app-region'), drag: getComputedStyle(document.querySelector('.home-top')).getPropertyValue('-webkit-app-region') }; });
    ok('三个按钮在右上角，46 × 56；品牌行可拖、按钮不可拖', b.right === 0 && b.top === 0 && b.w === 138 && b.h === 56 && b.n.join() === '最小化,最大化,关闭' && b.tab && b.region === 'no-drag' && b.drag === 'drag', b);
    ok('菜单栏不显示，菜单里的快捷键还在', await app.evaluate(({ BrowserWindow, Menu }) => !BrowserWindow.getAllWindows()[0].isMenuBarVisible() && !!Menu.getApplicationMenu().items.length));
    await win.screenshot({ path: path.join(SHOT, '207-win10-home.png') });
    await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; global.__c = []; let m = false; w.minimize = () => global.__c.push('min'); w.isMaximized = () => m; w.maximize = () => { m = true; global.__c.push('max'); w.emit('maximize'); }; w.unmaximize = () => { m = false; global.__c.push('restore'); w.emit('unmaximize'); }; });
    await win.click('.wb >> nth=0'); await win.click('.wb >> nth=1'); await win.waitForTimeout(150); const l1 = await win.getAttribute('.wb >> nth=1', 'aria-label'); await win.click('.wb >> nth=1'); await win.waitForTimeout(150); const l2 = await win.getAttribute('.wb >> nth=1', 'aria-label');
    ok('最小化 / 最大化 / 还原：命令和图标都对', (await app.evaluate(() => global.__c.join())) === 'min,max,restore' && l1 === '还原' && l2 === '最大化', { l1, l2 });
    const bg = (i) => win.evaluate((i) => getComputedStyle(document.querySelectorAll('.wb')[i]).backgroundColor, i);
    await win.hover('.wb >> nth=0'); const h0 = await bg(0); await win.hover('.wb >> nth=2'); const h2 = await bg(2); ok('悬停变灰，关闭变红', h0 === 'rgb(229, 229, 229)' && h2 === 'rgb(232, 17, 35)', { h0, h2 });
    await win.mouse.move(400, 700); await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.isFocused = () => false; w.emit('blur'); }); await win.waitForTimeout(150); ok('窗口失去焦点时变浅', await win.evaluate(() => document.querySelector('.win-btns').classList.contains('blur')));
    await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.isFocused = () => true; w.emit('focus'); });
    await win.keyboard.press('Shift+?'); await win.waitForSelector('.keys-dlg', { timeout: 4000 }).catch(() => {});
    const top = await win.evaluate(() => { const r = document.querySelectorAll('.wb')[2].getBoundingClientRect(); return !!document.elementFromPoint(r.left + 23, r.top + 28)?.closest('.wb.close'); }); const kt = await win.evaluate(() => document.querySelector('.keys-dlg')?.innerText || '');
    ok('弹窗打开时按钮在遮罩上面，仍能点', top && !!kt); ok('快捷键表有缩放和全屏', /界面放大/.test(kt) && /Ctrl\+0/.test(kt) && /F11/.test(kt));
    await win.screenshot({ path: path.join(SHOT, '207-win10-keys.png') }); await win.click('.wb >> nth=0'); ok('点窗口按钮不会关掉弹窗', !!(await win.$('.keys-dlg'))); await win.keyboard.press('Escape');
    await win.evaluate(() => { document.documentElement.dataset.fullscreen = '1'; }); ok('全屏时隐藏', !(await win.isVisible('.win-btns'))); await win.evaluate(() => { document.documentElement.dataset.fullscreen = ''; });
    await win.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await win.waitForTimeout(200); await win.screenshot({ path: path.join(SHOT, '207-win10-dark.png') });
    ok('没有 JS 报错', !errs.length, errs);
    const closed = new Promise((r) => app.on('close', () => r(true))); await win.click('.wb >> nth=2').catch(() => {}); ok('点关闭能退出', await Promise.race([closed, new Promise((r) => setTimeout(() => r(false), 8000))]));
    await app.close().catch(() => {});
  }
  // 3. 比较页工具栏不被窗口按钮压住（Win10 / Win11 一样；富文本和修订审阅两种工具栏都看）
  for (const [name, chrome] of [['Windows 10', 'custom'], ['Windows 11', 'overlay']]) {
    const { app, win } = await launch(chrome, tmp(), [S('示例合同_v1.docx'), S('示例合同_v2.docx')]); await win.waitForSelector('.tb-pos', { timeout: 60000 }); const out = [];
    for (const mode of [0, 2]) {
      await win.evaluate((m) => document.querySelectorAll('.nav-list .nav-item')[m].click(), mode); await win.waitForTimeout(600); await win.evaluate(() => [...document.querySelectorAll('.reviewer-ask .btn')].find((b) => /好的/.test(b.textContent))?.click()); await win.waitForTimeout(200);
      for (const w of W) { await win.setViewportSize({ width: w, height: 800 }); await win.waitForTimeout(400); out.push(await win.evaluate(() => Math.round(innerWidth - 138 - Math.max(...[...document.querySelectorAll('.tbar button, .tbar .filechip')].filter((x) => x.offsetWidth).map((x) => x.getBoundingClientRect().right))))); if (chrome === 'custom' && w === 1286 && !mode) await win.screenshot({ path: path.join(SHOT, '207-win10-result.png') }); }
    }
    ok(`比较页 ${name}：工具栏不压窗口按钮`, out.every((x) => x >= 8), out); await app.close();
  }
  // 4. 日期、同名文件
  {
    const cfg = tmp(); { const { app, win } = await launch('custom', cfg, [FX('A.docx'), FX('B.docx')]); await win.waitForSelector('.tb-pos', { timeout: 60000 }); await win.waitForTimeout(600); await app.close(); }
    const dir = fs.readdirSync(cfg).map((d) => path.join(cfg, d)).find((d) => fs.existsSync(path.join(d, 'recent.json'))); const f = path.join(dir, 'recent.json'); const one = JSON.parse(fs.readFileSync(f, 'utf8'))[0]; const now = new Date(), y = now.getFullYear();
    const mk = (a, b, time, ea = 'docx', eb = 'docx') => ({ ...one, a: { ...one.a, name: a, ext: ea, path: '/x/1/' + a }, b: { ...one.b, name: b, ext: eb, path: '/x/2/' + b }, time });
    const old = new Date(now.getTime() - 20 * 86400e3), ly = new Date(y - 1, 10, 18, 12);
    fs.writeFileSync(f, JSON.stringify([mk('DocDiff-测试报告.pdf', 'DocDiff-测试报告.pdf', Date.now() - 6 * 86400e3, 'pdf', 'pdf'), mk('服务合同.docx', '服务合同.pdf', Date.now() - 1000, 'docx', 'pdf'), mk('代持协议_V1.docx', '代持协议_V2.docx', old.getTime()), mk('代持协议_V1.docx', '代持协议_V3.docx', ly.getTime())]));
    const { app, win } = await launch('custom', cfg); await win.setViewportSize({ width: 1430, height: 800 }); await win.waitForTimeout(300);
    const r = await win.evaluate(() => [...document.querySelectorAll('.rec-row')].map((x) => [x.querySelector('.rc-name').textContent, x.querySelector('.rc-ver').textContent.replace(/\s/g, ''), x.querySelector('.rc-time').textContent]));
    const md = (d) => `${d.getMonth() + 1}月${d.getDate()}日`; const oldS = old.getFullYear() === y ? md(old) : `${old.getFullYear()}年${md(old)}`;
    ok('同名文件：名字写一次，版本列写「原始 → 修改后」', r[0][0] === 'DocDiff-测试报告' && r[0][1] === '原始→修改后', r[0]); ok('只有扩展名不同：版本列写类型', r[1][0] === '服务合同' && r[1][1] === 'DOCX→PDF', r[1]);
    ok('日期：今年写月日，跨年带年份', r[2][2] === oldS && r[3][2] === `${y - 1}年11月18日`, [r[2][2], r[3][2]]); await win.screenshot({ path: path.join(SHOT, '207-rows.png') }); await app.close();
  }
  console.log(fail ? `\n${fail} 项失败` : '\n全部通过'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
