import React, { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLeave } from '../components/Mascot';
import { FindAll } from '../components/FindBar';
import type { DocModel } from '../lib/model';
import type { DiffResult, Row } from '../lib/engine';
import { BlockGroup, RTok, splitCm } from '../components/DocBlock';
import type { CmRowView } from '../lib/comments';
import { CommentPin } from '../components/Comments';
import { SideHead } from '../components/CanvasHead';
import { t } from '../lib/i18n';
import { fmtText, blockTagText, blockNoteText } from '../lib/describe';
import { useSections, SecHead, SecHeadProps } from './sections';

function sideToks(r: Row, side: 'a' | 'b'): RTok[] {
  const out: RTok[] = [];
  r.merged.forEach((m, mi) => {
    const t = m[side];
    if (!t) return;
    let cls: string | undefined;
    let title: string | undefined;
    if (r.kind === 'modified' || r.kind === 'format' || r.kind === 'equal') {
      if (m.op === -1 && !(m as any).wsOnly) cls = 't-del';
      else if (m.op === 1 && !(m as any).wsOnly) cls = 't-ins';
      else if (m.fmt) { cls = 't-fmt'; title = fmtText(m.fmt); }
    }
    out.push({ tok: t, cls, cid: m.cid, title, mi });
  });
  return out;
}

/** 选中某处变更时滚动到它；skipRef 为 true 时跳过一次（由点击文档本身触发时，不要把页面拽走） */
export function useScrollToChange(ref: React.RefObject<HTMLElement>, selCid: number | null, rowOf: (cid: number) => number | undefined, onExpand?: (row: number) => void, skipRef?: React.MutableRefObject<boolean>, instantFar = false) {
  useEffect(() => {
    if (selCid == null || !ref.current) return;
    if (skipRef?.current) { skipRef.current = false; return; }
    const row = rowOf(selCid);
    if (row !== undefined) onExpand?.(row);
    // 两帧之后再找元素：被折叠的段落 / 区段刚刚展开，要等 React 把它渲染出来
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const root = ref.current;
      if (!root) return;
      const el = (root.querySelector(`[data-cid="${selCid}"]`) || (row !== undefined ? root.querySelector(`[data-row="${row}"]`) : null)) as HTMLElement | null;
      if (el) {
        scrollToEl(root, el, instantFar);
        const cell = el.closest('[data-row]') as HTMLElement | null;
        if (cell) { cell.classList.remove('row-flash'); void cell.offsetWidth; cell.classList.add('row-flash'); }
      }
    }));
  }, [selCid]);
}

/**
 * 滚到元素并居中。instantFar：距离超过 1.5 屏时直接跳过去，再在两帧后校正一次——
 * 正文按需挂载时，中间的段落边滚边挂载、高度会变，平滑滚动的终点会偏。
 */
export function scrollToEl(root: HTMLElement, el: HTMLElement, instantFar = false) {
  const sc = (root.classList.contains('scroll') ? root : root.closest('.scroll')) as HTMLElement | null;
  const far = instantFar && !!sc && Math.abs(el.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 2) > sc.clientHeight * 1.5;
  if (!far) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  el.scrollIntoView({ block: 'center', behavior: 'auto' });
  requestAnimationFrame(() => requestAnimationFrame(() => { if (el.isConnected) el.scrollIntoView({ block: 'center', behavior: 'auto' }); }));
}

// ---------- 正文按需挂载（1.7.4） ----------
// 1.7.3 把整篇正文一次挂到页面上（3000 段约 3 万个节点），切回富文本时整篇重建。
// 现在按行号每 CH 行分成一块，只挂载视口上下各一屏左右的块；其他块用同样高度的占位代替。
// 量过的块高度按“块内容 + 宽度”缓存，切回来时占位高度就是真实高度，滚动条和差异地图不跳。
const CH = 60;                 // 每块最多的行数
const CH_UNITS = 80;           // 每块最多约多少“排版行”（约两屏）（1.7.4 修：十几页 PDF 的段落很长，60 段一块就是上万个节点）
const ALL_BELOW = 360;         // 可见条目少于这么多、且总排版行少于 ALL_UNITS 时整篇挂载（小文档没必要分块）
const ALL_UNITS = 600;
/** 按行号切块：每块不超过 CH 行、也不超过约 CH_UNITS 排版行。只依赖比较结果，展开 / 折叠不改变分块，缓存的块高度继续有效 */
const BOUNDS = new WeakMap<object, { of: Int32Array; total: number; units: Float32Array }>();
function chunkBounds(res: DiffResult, A: DocModel, B: DocModel) {
  let v = BOUNDS.get(res);
  if (v) return v;
  const of = new Int32Array(res.rows.length);
  const units = new Float32Array(res.rows.length);
  let id = 0, n = 0, u = 0, total = 0;
  for (let i = 0; i < res.rows.length; i++) {
    const w = units[i] = unitsOf(i, res.rows, A, B);
    if (n > 0 && (n >= CH || u + w > CH_UNITS)) { id++; n = 0; u = 0; }
    of[i] = id; n++; u += w; total += w;
  }
  v = { of, total, units };
  BOUNDS.set(res, v);
  return v;
}
const HCACHE = new WeakMap<object, { h: Map<string, number>; unit: number }>();
type Item = number | { fold: number[] } | { sec: SecHeadProps };
interface Chunk { key: string; first: number; last: number; items: { it: Item; vi: number }[]; units: number }

/** 估算一个条目大约占几行，用于还没量过的块 */
function unitsOf(it: Item, rows: Row[], A: DocModel, B: DocModel) {
  if (typeof it !== 'number') return 1.6;
  const r = rows[it];
  const len = (side: 'a' | 'b') => {
    const ids = side === 'a' ? (r.ai !== undefined ? r.aList || [r.ai] : []) : (r.bi !== undefined ? r.bList || [r.bi] : []);
    const D = side === 'a' ? A : B;
    let n = 0;
    for (const i of ids) { const b = D.blocks[i]; if (b) n += b.kind === 'tr' ? (b.cells || []).reduce((s, c) => s + c.reduce((x, y) => x + y.t.length, 0), 0) : b.runs.reduce((x, y) => x + y.t.length, 0); }
    return n;
  };
  return 1 + Math.ceil(Math.max(len('a'), len('b')) / 34);
}

// ---------- 行框选 / 对齐 ----------
type Side = 'a' | 'b';
interface Box { top: number; left: number; width: number; height: number }
/** ci：点中的是 span 里第几个字（2.0.6：没变化的整段是一个 span，要落到具体的字才知道是哪一行） */
interface LineHit { row: number; side: Side; span: HTMLElement; ci: number; rect: DOMRect; twin?: { span: HTMLElement; rect: DOMRect } }
interface Align { row: number; side: Side; px: number }

/** span 在 y 处的那一行的矩形（一个词可能折行成多段） */
function lineRectAt(span: HTMLElement, y?: number): DOMRect | null {
  const rs = Array.from(span.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
  if (!rs.length) return null;
  if (y === undefined) return rs[0];
  return rs.find((r) => y >= r.top - 2 && y <= r.bottom + 2) || rs.reduce((a, b) => (Math.abs(a.top - y) < Math.abs(b.top - y) ? a : b));
}

/** span 里第 i 个字的矩形。图片等没有单一文字节点的，退回整个 span 的第一段 */
function charRect(span: HTMLElement, i: number): DOMRect | null {
  const n = span.firstChild;
  if (span.childNodes.length !== 1 || n?.nodeType !== 3) return lineRectAt(span);
  const len = (n as Text).length;
  if (!len) return lineRectAt(span);
  const k = Math.max(0, Math.min(i, len - 1));
  const g = document.createRange();
  g.setStart(n, k); g.setEnd(n, k + 1);
  // 行尾的空格没有宽度，取最后一段
  const rs = Array.from(g.getClientRects());
  return rs.find((r) => r.width > 0) || rs[rs.length - 1] || lineRectAt(span);
}
/** (x, y) 落在 span 的第几个字；不在字上时取 y 那一行的第一个字 */
function charAt(span: HTMLElement, x: number, y: number): number {
  const n = span.firstChild;
  if (span.childNodes.length !== 1 || n?.nodeType !== 3) return 0;
  const len = (n as Text).length;
  const cr = (document as any).caretRangeFromPoint?.(x, y) as Range | null;
  if (cr && cr.startContainer === n) {
    // 光标可能落在这个字的后面，也可能在上一行末尾：挑和 y 同一行的那个
    for (const k of [cr.startOffset, cr.startOffset - 1]) { const r = k >= 0 && k < len ? charRect(span, k) : null; if (r && y >= r.top - 2 && y <= r.bottom + 2) return k; }
  }
  let lo = 0, hi = len - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; const r = charRect(span, m); if (r && r.bottom + 1 < y) lo = m + 1; else hi = m; }
  return lo;
}

export const RichView = React.memo(function RichView({ A, B, res, selCid, onSel, hideUnchanged, cm, cmOpen, jumpTo, toolsSlot, verA, verB }: { /** 2.0.8：往来稿的版本（"3|ours"），标题行用 */ verA?: string; verB?: string; A: DocModel; B: DocModel; res: DiffResult; selCid: number | null; onSel: (id: number) => void; hideUnchanged: boolean; toolsSlot?: (el: HTMLElement | null) => void;
  /** 1.9.5：批注（每行的批注标和点线）、打开着的批注、要跳到的行（检查器里点了没有修订的批注） */
  cm?: Map<number, CmRowView>; cmOpen?: string | null; jumpTo?: { row: number; n: number } | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const richRef = useRef<HTMLDivElement>(null);
  const skipScroll = useRef(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [hover, setHover] = useState<{ a?: Box; b?: Box; side: Side } | null>(null);
  const [pinned, setPinned] = useState<{ a?: Box; b?: Box; row: number; ok: boolean } | null>(null);
  const [align, setAlign] = useState<Align | null>(null);
  const [tick, setTick] = useState(0);
  const anchor = useRef<{ span: HTMLElement; ci: number; top: number; h0: number } | null>(null);
  // 2.0.6：真的挪了、或另一侧没有对应内容时才提示；本来就齐的只框出来
  const [chip, chipOut] = useLeave<string>(pinned && !pinned.ok ? 'lone' : align ? 'moved' : null, 150);
  useEffect(() => { setExpanded(new Set()); setAlign(null); setPinned(null); setHover(null); }, [res]);
  const rowOfCid = (cid: number) => res.changes.find((c) => c.id === cid)?.row;
  const bounds = chunkBounds(res, A, B);
  const secs = useSections(res);
  useScrollToChange(ref, selCid, rowOfCid, (row) => { secs.reveal(res.rows[row]?.sec); setForce([bounds.of[row] ?? 0]); if (hideUnchanged && !expanded.has(row)) setExpanded((s) => new Set(s).add(row)); }, skipScroll, true);

  const rows = res.rows;
  // 1.9.5：检查器里点了一条批注：跳到那一行（隐藏未变化时先展开）
  useEffect(() => {
    if (!jumpTo) return;
    const row = jumpTo.row;
    secs.reveal(res.rows[row]?.sec);
    if (hideUnchanged && !expanded.has(row)) setExpanded((st) => new Set(st).add(row));
    jump(row);
  }, [jumpTo?.n]);

  // 把屏幕坐标换算成 .rich 内的坐标（随内容一起滚动）
  const toBox = useCallback((rect: DOMRect, cell: HTMLElement): Box => {
    const base = richRef.current!.getBoundingClientRect();
    const blk = (cell.querySelector('.blk') as HTMLElement) || cell;
    const br = blk.getBoundingClientRect();
    return { top: rect.top - base.top - 3, left: br.left - base.left - 8, width: br.width + 16, height: rect.height + 6 };
  }, []);

  /** 找到鼠标所在的那一行，以及另一侧对应的位置 */
  const hitTest = useCallback((x: number, y: number, target: HTMLElement): LineHit | null => {
    const cell = target.closest('.cell[data-side]') as HTMLElement | null;
    if (!cell || cell.classList.contains('ph')) return null;
    let span = target.closest('[data-mi]') as HTMLElement | null;
    if (!span) {
      const cr = (document as any).caretRangeFromPoint?.(x, y) as Range | null;
      const node = cr?.startContainer;
      const el = node ? (node.nodeType === 3 ? node.parentElement : (node as HTMLElement)) : null;
      span = el?.closest('[data-mi]') as HTMLElement | null;
      if (span && !cell.contains(span)) span = null;
    }
    if (!span) {
      // 行尾空白处：取这一格里离 y 最近的一个词
      let best: HTMLElement | null = null, bd = 1e9;
      cell.querySelectorAll<HTMLElement>('[data-mi]').forEach((s) => { const r = lineRectAt(s, y); if (r) { const d = Math.abs((r.top + r.bottom) / 2 - y); if (d < bd) { bd = d; best = s; } } });
      if (!best || bd > 30) return null;
      span = best;
    }
    return resolve(cell, span, charAt(span, x, y));
  }, [rows]);

  /** 从“这一格的第几个字”找到这一行，以及另一侧同一个字（或离它最近的字）所在的那一行 */
  const resolve = (cell: HTMLElement, span: HTMLElement, ci: number): LineHit | null => {
    const rect = charRect(span, ci);
    if (!rect) return null;
    const row = Number(cell.dataset.row), side = cell.dataset.side as Side;
    const other: Side = side === 'a' ? 'b' : 'a';
    const otherCell = richRef.current!.querySelector(`.cell[data-row="${row}"][data-side="${other}"]`) as HTMLElement | null;
    const hit: LineHit = { row, side, span, ci, rect };
    if (!otherCell || otherCell.classList.contains('ph')) return hit;
    const merged = rows[row].merged;
    const range = (el: HTMLElement) => ({ el, a: Number(el.dataset.mi), b: Number(el.dataset.mj ?? el.dataset.mi) });
    const others = Array.from(otherCell.querySelectorAll<HTMLElement>('[data-mi]')).map(range);
    type Hit = { span: HTMLElement; rect: DOMRect };
    /** 这一侧 el 的第 c 个字 → 另一侧同一个字；near：没有同一个字时取离它最近的（相同的词优先，其次是被替换的词） */
    const twinOf = (el: HTMLElement, c: number, near: boolean): Hit | null => {
      // span 覆盖 data-mi..data-mj 一段序号：先按字数找到是其中哪个词、词里第几个字
      const me = range(el);
      let mi = me.a, off = c;
      for (let k = me.a; k <= me.b; k++) { const len = merged[k]?.[side]?.t.length || 0; if (!len) continue; mi = k; if (off < len) break; if (k < me.b) off -= len; }
      for (let d = 0; d < (near ? merged.length : 1); d++) {
        for (const k of d === 0 ? [mi] : [mi - d, mi + d]) {
          const tk = merged[k]?.[other];
          if (!tk || tk.sep || tk.psep || tk.ws) continue;
          const o = others.find((x) => k >= x.a && k <= x.b);
          if (!o) continue;
          let at = d === 0 ? Math.min(off, tk.t.length - 1) : k < mi ? tk.t.length - 1 : 0;
          for (let q = o.a; q < k; q++) at += merged[q]?.[other]?.t.length || 0;
          const r2 = charRect(o.el, at);
          if (r2) return { span: o.el, rect: r2 };
        }
      }
      return null;
    };
    // 按整行里大多数字落在哪一行来定，不只看点中的那个字：行首一个字在另一侧排在上一行末尾时，不该为它挪一整行
    const y = (rect.top + rect.bottom) / 2;
    const votes: { top: number; n: number; hit: Hit }[] = [];
    cell.querySelectorAll<HTMLElement>('[data-mi]').forEach((el) => {
      const line = Array.from(el.getClientRects()).find((r) => r.width > 0 && y > r.top && y < r.bottom);
      const len = el.textContent?.length || 0;
      if (!line || !len) return;
      const from = charAt(el, line.left + 1, y), to = charAt(el, line.right - 1, y);
      const step = Math.max(1, Math.floor((to - from + 1) / 16));
      for (let c = from; c <= to; c += step) {
        const h = twinOf(el, c, false);
        if (!h) continue;
        const mid = (h.rect.top + h.rect.bottom) / 2;
        const v = votes.find((x) => Math.abs(x.top - mid) < h.rect.height / 2);
        if (v) v.n += step; else votes.push({ top: mid, n: step, hit: h });
      }
    });
    votes.sort((a, b) => b.n - a.n);
    hit.twin = votes[0]?.hit || twinOf(span, ci, true) || undefined;
    return hit;
  };

  const boxesOf = (hit: LineHit) => {
    const cell = hit.span.closest('.cell') as HTMLElement;
    const out: { a?: Box; b?: Box } = { [hit.side]: toBox(hit.rect, cell) };
    if (hit.twin) out[hit.side === 'a' ? 'b' : 'a'] = toBox(hit.twin.rect, hit.twin.span.closest('.cell') as HTMLElement);
    return out;
  };

  const raf = useRef(0);
  const onMove = (e: React.MouseEvent) => {
    const { clientX: x, clientY: y } = e;
    const target = e.target as HTMLElement;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (!richRef.current) return;
      const hit = hitTest(x, y, target);
      setHover(hit ? { ...boxesOf(hit), side: hit.side } : null);
    });
  };

  const onClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.movetag, button, .cm-mark')) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return; // 正在选中文字，不做对齐
    const target = e.target as HTMLElement;
    const hit = hitTest(e.clientX, e.clientY, target);
    const el = target.closest('[data-cid]') as HTMLElement | null;
    // 2.0.6（R9）：点差异只是选中它，不对齐
    if (el?.dataset.cid) { skipScroll.current = true; onSel(Number(el.dataset.cid)); return; }
    if (!hit) { setPinned(null); return; }
    cancelAnimationFrame(glide.current);
    if (!hit.twin) {
      // 另一侧没有可对齐的内容：只保留所选这一行
      setPinned({ ...boxesOf(hit), row: hit.row, ok: false });
      return;
    }
    // 去掉当前这一行已有的偏移（按画面上的实际高度，动画途中点也对），得到“自然位置”，再决定把哪一侧往下推
    const pad = (s: Side) => (richRef.current!.querySelector(`.cell[data-row="${hit.row}"][data-side="${s}"] > .align-spacer`) as HTMLElement | null)?.getBoundingClientRect().height || 0;
    const other: Side = hit.side === 'a' ? 'b' : 'a';
    const diff = (hit.rect.top - pad(hit.side)) - (hit.twin.rect.top - pad(other));
    const next: Align | null = Math.abs(diff) < 2 ? null : diff > 0 ? { row: hit.row, side: other, px: diff } : { row: hit.row, side: hit.side, px: -diff };
    anchor.current = { span: hit.span, ci: hit.ci, top: hit.rect.top, h0: next ? pad(next.side) : 0 };
    setTick((t) => t + 1);
    setAlign(next);
    setPinned({ row: hit.row, ok: true }); // 位置在布局后重新计算
  };

  // 对齐后：点击的那一行在屏幕上不动，并重新计算框的位置（只在点击后执行一次）。
  // 2.0.6：先按终点排好、量好，再从旧高度动过去；途中每一帧都把点的那一行按住
  const glide = useRef(0);
  useLayoutEffect(() => {
    const a = anchor.current;
    if (!a || !ref.current || !richRef.current) return;
    anchor.current = null;
    if (!a.span.isConnected) return;
    const cell = a.span.closest('.cell') as HTMLElement;
    const settle = () => {
      const r = charRect(a.span, a.ci);
      if (!r || !ref.current) return;
      const d = r.top - a.top;
      if (Math.abs(d) > 0.5) ref.current.scrollTop += d;
      const hit = resolve(cell, a.span, a.ci);
      if (hit) setPinned({ ...boxesOf(hit), row: hit.row, ok: !!hit.twin });
    };
    settle();
    const sp = align && (richRef.current.querySelector(`.cell[data-row="${align.row}"][data-side="${align.side}"] > .align-spacer`) as HTMLElement | null);
    if (!sp || !align || Math.abs(align.px - a.h0) < 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const D = 220 /* --dur-advance */, to = align.px;
    let t0 = 0;
    const step = (now: number) => {
      if (!sp.isConnected) return;
      t0 = t0 || now;
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
      sp.style.height = `${a.h0 + (to - a.h0) * e}px`;
      settle();
      if (p < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  }, [tick]);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { cancelAnimationFrame(glide.current); setAlign(null); setPinned(null); setHover(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---------- 按需挂载 ----------
  const [win, setWin] = useState<{ lo: number; hi: number }>({ lo: 0, hi: 0 });   // 先只挂第一块，量过视口后再补
  const [force, setForce] = useState<number[]>([]);          // 跳转目标所在的块
  const [selSpan, setSelSpan] = useState<{ lo: number; hi: number } | 'all' | null>(null); // 正在选中文字时不卸载
  const [, setMeasured] = useState(0);
  const chunkEls = useRef(new Map<number, HTMLElement>());
  const [width, setWidth] = useState(0);

  const ensureRow = useCallback((row: number) => setForce([chunkBounds(res, A, B).of[row] ?? 0]), [res, A, B]);
  const jump = useCallback((row: number) => {
    ensureRow(row);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = ref.current?.querySelector(`[data-row="${row}"]`) as HTMLElement | null;
      if (!el || !ref.current) return;
      scrollToEl(ref.current, el, true);
      el.classList.remove('row-flash'); void el.offsetWidth; el.classList.add('row-flash');
    }));
  }, [ensureRow]);

  // 隐藏未变化：每个变化前后保留 1 段；页眉 / 页脚 / 脚注各自一个区段，可以折叠
  const visible: Item[] = [];
  const keep = new Array(rows.length).fill(!hideUnchanged);
  if (hideUnchanged) rows.forEach((r, i) => { if (r.kind !== 'equal') for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < rows.length && (rows[k].sec || 'body') === (r.sec || 'body')) keep[k] = true; });
  let buf: number[] = [];
  const flushFold = () => { if (buf.length) { visible.push({ fold: buf }); buf = []; } };
  rows.forEach((r, i) => {
    const head = secs.headAt(i);
    if (head) { flushFold(); visible.push({ sec: head }); }
    if (secs.hidden(r.sec)) return;
    if (keep[i] || expanded.has(i)) { flushFold(); visible.push(i); }
    else buf.push(i);
  });
  flushFold();

  // 按行号分块：展开 / 折叠只影响所在的块，其他块的缓存高度仍然有效
  const chunks: Chunk[] = [];
  {
    const byB = new Map<number, Chunk>();
    let pendingSec: { it: Item; vi: number }[] = [];
    const rowOfItem = (it: Item) => (typeof it === 'number' ? it : 'fold' in it ? it.fold[0] : -1);
    visible.forEach((it, vi) => {
      const row = rowOfItem(it);
      if (row < 0) { pendingSec.push({ it, vi }); return; }
      const b = bounds.of[row] ?? 0;
      let c = byB.get(b);
      if (!c) { c = { key: '', first: row, last: row, items: [], units: 0 }; byB.set(b, c); chunks.push(c); (c as any).b = b; }
      for (const p of pendingSec) { c.items.push(p); c.units += 1.6; }
      pendingSec = [];
      c.items.push({ it, vi }); c.units += typeof it === 'number' ? bounds.units[it] : unitsOf(it, rows, A, B);
      c.last = typeof it === 'number' ? it : (it as { fold: number[] }).fold[(it as { fold: number[] }).fold.length - 1];
    });
    if (pendingSec.length) {
      if (!chunks.length) { const c: Chunk = { key: '', first: 0, last: 0, items: [], units: 0 }; (c as any).b = 0; chunks.push(c); }
      const c = chunks[chunks.length - 1];
      for (const p of pendingSec) { c.items.push(p); c.units += 1.6; }
    }
    const k = (it: Item) => (typeof it === 'number' ? 'r' + it : 'fold' in it ? `f${it.fold[0]}-${it.fold.length}` : 's' + (it as any).sec.sec + ((it as any).sec.open ? 'o' : 'c'));
    for (const c of chunks) c.key = `${c.items.length}|${k(c.items[0].it)}|${k(c.items[c.items.length - 1].it)}`;
  }
  const windowed = visible.length > ALL_BELOW || bounds.total > ALL_UNITS;
  const bOf = (c: Chunk) => (c as any).b as number;
  const cache = (() => { let c = HCACHE.get(res); if (!c) { c = { h: new Map(), unit: 26 }; HCACHE.set(res, c); } return c; })();
  const hKey = (c: Chunk) => `${width}|${align && align.row >= c.first && align.row <= c.last ? 'al' + align.px : ''}|${c.key}`;
  const estH = (c: Chunk) => cache.h.get(hKey(c)) ?? Math.round(c.units * cache.unit);

  // 选中的差异、对齐的行所在的块总要挂着
  const selRowIdx = selCid != null ? rowOfCid(selCid) : undefined;
  const findAll = useContext(FindAll);
  const isMounted = (ci: number, c: Chunk) => {
    if (!windowed || selSpan === 'all' || findAll) return true;
    const b = bOf(c);
    if (ci >= win.lo && ci <= win.hi) return true;
    if (selSpan && ci >= selSpan.lo && ci <= selSpan.hi) return true;
    if (force.includes(b)) return true;
    if (selRowIdx !== undefined && bounds.of[selRowIdx] === b) return true;
    if (align && bounds.of[align.row] === b) return true;
    return false;
  };

  // 根据滚动位置决定挂哪些块：视口往上一屏、往下两屏
  const recompute = useCallback(() => {
    const sc = ref.current, rich = richRef.current;
    if (!sc || !rich) return;
    const kids = Array.from(rich.querySelectorAll<HTMLElement>(':scope > [data-chunk]'));
    if (!kids.length) return;
    const top = sc.scrollTop - sc.clientHeight, bottom = sc.scrollTop + sc.clientHeight * 2;
    let lo = -1, hi = -1;
    kids.forEach((el, i) => { const y = el.offsetTop, h = el.offsetHeight; if (y + h >= top && y <= bottom) { if (lo < 0) lo = i; hi = i; } });
    if (lo < 0) { lo = hi = kids.length - 1; }
    setWin((w) => (w.lo === lo && w.hi === hi ? w : { lo, hi }));
  }, []);
  useEffect(() => {
    const sc = ref.current;
    if (!sc) return;
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(recompute); };
    sc.addEventListener('scroll', on, { passive: true });
    const ro = new ResizeObserver(() => { setWidth(Math.round(sc.clientWidth / 8) * 8); on(); });
    ro.observe(sc);
    return () => { sc.removeEventListener('scroll', on); ro.disconnect(); cancelAnimationFrame(raf); };
  }, [recompute]);
  // 跳转目标挂上以后，过一会儿就不再强制
  useEffect(() => { if (!force.length) return; const t = setTimeout(() => setForce([]), 4000); return () => clearTimeout(t); }, [force]);

  // 正在选中文字：选区两端之间的块全部挂上、且不卸载；全选时挂载全文
  useEffect(() => {
    const onSel = () => {
      const rich = richRef.current;
      const sel = window.getSelection();
      if (!rich || !sel || sel.isCollapsed || !sel.rangeCount) { setSelSpan((x) => (x ? null : x)); return; }
      const r = sel.getRangeAt(0);
      if (!r.intersectsNode(rich)) { setSelSpan((x) => (x ? null : x)); return; }
      const ci = (n: Node | null) => { const el = n && (n.nodeType === 3 ? n.parentElement : (n as HTMLElement)); const c = el?.closest?.('[data-chunk]') as HTMLElement | null; return c && rich.contains(c) ? Number(c.dataset.chunk) : null; };
      const a = ci(r.startContainer), b = ci(r.endContainer);
      if (a === null || b === null) { setSelSpan((x) => (x === 'all' ? x : 'all')); return; }
      const lo = Math.min(a, b), hi = Math.max(a, b);
      setSelSpan((x) => (x && x !== 'all' && x.lo === lo && x.hi === hi ? x : { lo, hi }));
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  // 每次渲染后量一下挂着的块，更新缓存；平均每“行”多高用于估算没量过的块
  useLayoutEffect(() => {
    if (!windowed || !width) return;
    let changed = false, sumH = 0, sumU = 0;
    chunks.forEach((c, ci) => {
      const el = chunkEls.current.get(ci);
      if (!el || el.dataset.ph) return;
      const h = el.offsetHeight;
      const k = hKey(c);
      if (cache.h.get(k) !== h) { cache.h.set(k, h); changed = true; }
      sumH += h; sumU += c.units;
    });
    if (sumU > 0) { const u = sumH / sumU; if (Math.abs(u - cache.unit) / cache.unit > 0.05) { cache.unit = u; changed = true; } }
    if (changed) setMeasured((n) => n + 1);
  });

  const isSec = (x: Item | undefined) => !!x && typeof x === 'object' && 'sec' in x;
  const frame = (b: Box | undefined, cls: string) => b && <div className={`line-frame ${cls}`} style={{ top: b.top, left: b.left, width: b.width, height: b.height }} />;
  const renderItem = (v: Item, vi: number) => {
    if (isSec(v)) return <SecHead key={'s' + vi} {...(v as { sec: SecHeadProps }).sec} span />;
    const edge = (vi === 0 || isSec(visible[vi - 1]) ? ' first' : '') + (vi === visible.length - 1 || isSec(visible[vi + 1]) ? ' last' : '') + (typeof v === 'number' && rows[v].sec && rows[v].sec !== 'body' ? ' sec-s' : '');
    if (typeof v !== 'number') {
      const f = v as { fold: number[] };
      const expand = () => setExpanded((st) => { const x = new Set(st); f.fold.forEach((i) => x.add(i)); return x; });
      return (
        <React.Fragment key={'f' + f.fold[0]}>
          <div className={`cell fold-cell${edge}`}><button className="btn sm plain block" onClick={expand}>{t('⋯ {n} 个未变化的段落', { n: f.fold.length })}</button></div>
          <div className={`cell fold-cell${edge}`}><button className="btn sm plain block" onClick={expand}>{t('⋯ {n} 个未变化的段落', { n: f.fold.length })}</button></div>
        </React.Fragment>
      );
    }
    const r = rows[v];
    const whole = r.kind === 'removed' || r.kind === 'added' || r.kind.startsWith('moved');
    const hasSel = selCid != null && (whole ? r.cids.includes(selCid) : (r.blockCid === selCid || r.cids.includes(selCid)));
    const cmv = cm?.get(v);
    return <RichRow key={v} v={v} r={r} A={A} B={B} edge={edge} selRow={selCid != null && (whole ? r.cids.includes(selCid) : r.blockCid === selCid)} sc={!whole && hasSel ? selCid : null}
      alignA={align && align.row === v && align.side === 'a' ? align.px : 0} alignB={align && align.row === v && align.side === 'b' ? align.px : 0} onJump={jump}
      cmv={cmv} cmOpen={cmv && cmOpen && cmv.pins.some((p) => p.threads.some((x) => x.key === cmOpen)) ? cmOpen : null} />;
  };
  return (
    <>
      <div className="scroll" ref={ref} onClick={onClick} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <div className={`rich doc chunked`} ref={richRef}>
          <div className="rich-head">
            {/* 2.0.0 打磨 L1：文件标签和「只看变化」开关同一行，整行吸顶 */}
            {/* 2.0.8（R15）：工具栏已经写了类型和文件名，这里只写这一栏是什么；往来稿写版本号和文件名 */}
            <div className="colhead"><SideHead side={0} type={A.type} name={A.file.name} ver={verA} /></div>
            <div className="colhead"><SideHead side={1} type={B.type} name={B.file.name} ver={verB} /><span className="rh-tools" ref={toolsSlot} /></div>
          </div>
          {chunks.map((c, ci) => isMounted(ci, c)
            ? <div key={'c' + bOf(c)} className="rich-chunk" data-chunk={ci} ref={(el) => { if (el) chunkEls.current.set(ci, el); else chunkEls.current.delete(ci); }}>{c.items.map(({ it, vi }) => renderItem(it, vi))}</div>
            : <div key={'c' + bOf(c)} className="rich-ph" data-chunk={ci} data-ph="1" data-rows={`${c.first}-${c.last}`} style={{ height: estH(c) }} ref={(el) => { if (el) chunkEls.current.set(ci, el); else chunkEls.current.delete(ci); }} aria-hidden="true">
                <div className="cell vspace" /><div className="cell vspace" />
              </div>)}
          {hover && frame(hover[hover.side], 'hover')}
          {hover && frame(hover[hover.side === 'a' ? 'b' : 'a'], 'hover twin')}
          {pinned && frame(pinned.a, pinned.ok ? 'pinned' : 'pinned lone')}
          {pinned && frame(pinned.b, pinned.ok ? 'pinned' : 'pinned lone')}
        </div>
      </div>
      {chip && (
        <div className={`align-chip${chipOut ? ' out' : ''}`} role="status">
          {t(chip === 'lone' ? '另一侧没有可对应的内容，已标记所选行' : '已把两侧对齐到所选行')}
          <button className="btn sm plain" onClick={() => { cancelAnimationFrame(glide.current); setAlign(null); setPinned(null); setHover(null); }}>{t(chip === 'lone' ? '取消标记' : '撤销对齐')}</button>
        </div>
      )}
    </>
  );
});

/** 一行（左右两格）。按值比较 props：选中别的差异、对齐别的行时，这一行不重新渲染 */
const RichRow = React.memo(function RichRow({ v, r, A, B, edge, selRow, sc, alignA, alignB, onJump, cmv, cmOpen }: {
  v: number; r: Row; A: DocModel; B: DocModel; edge: string; selRow: boolean; sc: number | null; alignA: number; alignB: number; onJump: (row: number) => void;
  cmv?: CmRowView; cmOpen?: string | null;
}) {
  const pin = (side: Side) => {
    const p = cmv?.pins.find((x) => x.side === side);
    return p ? <div className="cm-pins">{<CommentPin threads={p.threads} open={!!cmOpen && p.threads.some((x) => x.key === cmOpen)} />}</div> : null;
  };
  const hasPin = (side: Side) => (cmv?.pins.some((x) => x.side === side) ? ' has-cm' : '');
  const la = r.ai !== undefined ? (r.aList || [r.ai]).map((i) => A.blocks[i]) : null;
  const lb = r.bi !== undefined ? (r.bList || [r.bi]).map((i) => B.blocks[i]) : null;
  const sr = selRow ? ' sel-row' : '';
  const moveTag = (side: Side) => {
    if (r.kind === 'moved-from' && side === 'a') return <span className="movetag" onClick={(e) => { e.stopPropagation(); onJump(r.moveRow!); }}>{t('已移动')} {r.moveRow! > v ? '↓' : '↑'}</span>;
    if (r.kind === 'moved-to' && side === 'b') return <span className="movetag" onClick={(e) => { e.stopPropagation(); onJump(r.moveRow!); }}>{t(r.moveRow! < v ? '从上方移来' : '从下方移来')} {r.moveRow! < v ? '↑' : '↓'}</span>;
    return null;
  };
  return (
    <>
      <div className={`cell k-${r.kind}${edge}${la ? sr : ' ph'}${hasPin('a')}`} data-row={v} data-side="a">
        {alignA > 0 && <div className="align-spacer" style={{ height: alignA }} />}
        {la ? <BlockGroup blocks={la} toks={splitCm(sideToks(r, 'a'), cmv?.slices, 'a')} selCid={sc} className={r.blockDesc ? 'bnote' : ''} /> : <div className="phline" />}
        {moveTag('a')}
        {pin('a')}
      </div>
      <div className={`cell k-${r.kind}${edge}${lb ? sr : ' ph'}${hasPin('b')}`} data-row={v} data-side="b">
        {alignB > 0 && <div className="align-spacer" style={{ height: alignB }} />}
        {lb ? <BlockGroup blocks={lb} toks={splitCm(sideToks(r, 'b'), cmv?.slices, 'b')} selCid={sc} className={r.blockDesc ? 'bnote' : ''} /> : <div className="phline" />}
        {pin('b')}
        {moveTag('b')}
        {r.blockDesc && <span className="movetag fmt" data-cid={r.blockCid} title={blockNoteText(r.blockDesc)}>{blockTagText(r.blockDesc)}</span>}
      </div>
    </>
  );
});
