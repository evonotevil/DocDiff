// 2.0.9：从首页进入比较页的过渡——两个文件名从卡片（或记录那一行、模板弹窗）走到工具栏，其余淡出淡入。
// 做法：切换前把首页复制一层盖在最上面，比较页在下面正常挂载；下一帧量好位置，用合成层动画（只动 transform / opacity）。
// 不拦鼠标、不等动画：比较页一挂上就能点。系统开了「减少动态效果」时什么都不做，直接切换。
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 读时长变量。打包后 220ms 会被压成 .22s，两种写法都要认 */
const ms = (name: string, dflt: number) => { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(), n = parseFloat(v); return Number.isFinite(n) && n > 0 ? (/[^m]s$/.test(v) ? n * 1000 : n) : dflt; };

interface Src { left: number; mid: number; size: number }
interface Pending { layer: HTMLElement; src: Src[]; timer: ReturnType<typeof setTimeout> }
let row: HTMLElement | null = null;
let pending: Pending | null = null;
let stop: (() => void) | null = null;

/** 记下是从哪一行打开的（首页记录、往来稿）；null = 不是从列表打开 */
export const enterFrom = (el: HTMLElement | null) => { row = el; };

function sources(home: HTMLElement): HTMLElement[] {
  const pick = (sel: string, root: ParentNode = home) => [...root.querySelectorAll<HTMLElement>(sel)];
  const dlg = pick('.tpl-dlg .pair-row .nm');
  if (dlg.length === 2) return dlg;
  if (row?.isConnected && home.contains(row)) {
    const pair = pick('.rc-name.pair .mid-name', row);
    return pair.length === 2 ? pair : [...pick('.rc-name', row).slice(0, 1), ...pick('.rc-ver', row).slice(0, 1)];
  }
  return pick('.drop.filled .dz-file .name, .drop.compact.filled .mid-name');
}

/** 切换之前调用。不在首页、或不需要动画时什么都不做 */
export function captureHome() {
  cancelEnter();
  const home = document.querySelector<HTMLElement>('.app.home');
  if (!home || reduced() || document.hidden) { row = null; return; }
  const els = sources(home);
  const src = els.map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, mid: r.top + r.height / 2, size: parseFloat(getComputedStyle(e).fontSize) || 15 }; });
  els.forEach((e) => e.setAttribute('data-enter', ''));
  const scrolled = [...home.querySelectorAll('*')].map((e, i) => [i, e.scrollTop] as const).filter(([, y]) => y > 0);
  const layer = home.cloneNode(true) as HTMLElement;
  els.forEach((e) => e.removeAttribute('data-enter'));
  layer.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  layer.classList.add('enter-layer'); layer.setAttribute('aria-hidden', 'true'); layer.inert = true;
  layer.style.background = getComputedStyle(document.body).backgroundColor;
  document.body.appendChild(layer);
  const all = layer.querySelectorAll('*'); scrolled.forEach(([i, y]) => { if (all[i]) all[i].scrollTop = y; });
  row = null;
  // 比较页没挂上（读文件出错等）时，这一层不能一直盖着
  pending = { layer, src: els.length === 2 ? src : [], timer: setTimeout(cancelEnter, 1500) };
}

/** 比较页挂上之后调用 */
export function playEnter() {
  const p = pending; if (!p) return;
  pending = null; clearTimeout(p.timer);
  const ghosts: HTMLElement[] = [], hidden: HTMLElement[] = [], anims: Animation[] = [];
  let raf = 0;
  const end = () => { cancelAnimationFrame(raf); clearTimeout(guard); anims.forEach((a) => a.cancel()); ghosts.forEach((g) => g.remove()); hidden.forEach((e) => { e.style.visibility = ''; }); p.layer.remove(); if (stop === end) stop = null; };
  const guard = setTimeout(end, 1500);
  stop = end;
  raf = requestAnimationFrame(() => {
    const shell = document.querySelector<HTMLElement>('.app.shell');
    if (!shell) { end(); return; }
    const run = (e: HTMLElement, k: Keyframe[], duration: number, easing = 'ease-out', delay = 0) => { const a = e.animate(k, { duration, easing, delay, fill: 'both' }); anims.push(a); return a.finished; };
    const move = ms('--dur-advance', 220), out = ms('--dur-press', 100), inn = ms('--dur-hover', 150);
    const ver = shell.querySelector('.tbar .ver-chip');
    const to = [...(ver ? ver.querySelectorAll<HTMLElement>('.mid-name, .vv') : shell.querySelectorAll<HTMLElement>('.tbar .filechip .name'))];
    const jobs: Promise<unknown>[] = [run(p.layer, [{ opacity: 1 }, { opacity: 0 }], out), run(shell, [{ opacity: 0 }, { opacity: 1 }], inn, 'ease-out', 60)];
    if (p.src.length === 2 && to.length === 2) to.forEach((e, i) => {
      const r = e.getBoundingClientRect(); if (!r.width) return;
      const s = p.src[i], cs = getComputedStyle(e), g = document.createElement('div');
      g.className = (ver ? 'ver-chip' : 'filechip') + ' enter-ghost'; g.setAttribute('aria-hidden', 'true');
      g.appendChild(e.cloneNode(true));
      Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: Math.ceil(r.width) + 1 + 'px', height: r.height + 'px', font: cs.font, color: cs.color });
      document.body.appendChild(g); ghosts.push(g);
      e.style.visibility = 'hidden'; hidden.push(e);
      jobs.push(run(g, [{ transform: `translate(${s.left - r.left}px, ${s.mid - r.top - r.height / 2}px) scale(${s.size / (parseFloat(cs.fontSize) || s.size)})` }, { transform: 'none' }], move, 'cubic-bezier(.2,.8,.2,1)'));
    });
    p.layer.querySelectorAll<HTMLElement>('[data-enter]').forEach((e) => { if (ghosts.length) e.style.visibility = 'hidden'; });
    Promise.all(jobs).then(end, () => {});
  });
}
export function cancelEnter() {
  if (pending) { clearTimeout(pending.timer); pending.layer.remove(); pending = null; }
  stop?.();
}
/** 过渡放完（没有在放就立刻） */
export const enterDone = () => new Promise<void>((ok) => { const look = () => (pending || stop ? setTimeout(look, 30) : ok()); look(); });
