// 2.0.3 R3：PDF 里有边框的表格按表格线识别单元格。
// 以前表格靠逐行猜（同一行字间距大才算分列），单元格里的字一换行就对不上列，表格被拆成小表格和散段落。
// 这里从页面的绘制指令里读出横线、竖线（描边的线段 / 矩形，或画成细长填充矩形的边框），
// 合并成网格；落在同一个格子里的文字（不管几行）归到这一格。没有边框的表格不受影响，仍按逐行规则。
// 坐标都是 PDF 用户空间（y 向上），和 getTextContent 的 transform 一致。

export interface Seg { o: 'h' | 'v'; a: number; b: number; c: number } // h：y=c，x 从 a 到 b；v：x=c，y 从 a 到 b
export interface GridRow { top: number; bottom: number; cols: [number, number][] }
export interface Grid { x1: number; x2: number; y1: number; y2: number; rows: GridRow[] }

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5],
];
const ap = (m: M, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]] as const;

const THIN = 3; // 比这细的才算表格线（pt）
const TOL = 2; // 端点 / 交点容差（pt）

/** 从 getOperatorList 的结果里读出表格线。注释（表单控件等）的外观不算。 */
export function extractRules(ol: { fnArray: number[]; argsArray: any[] }, OPS: Record<string, number>): Seg[] {
  const segs: Seg[] = [];
  let ctm: M = [1, 0, 0, 1, 0, 0];
  const stack: M[] = [];
  let lw = 1;
  const lwStack: number[] = [];
  let path: { x1: number; y1: number; x2: number; y2: number; rect: boolean }[] = [];
  let inAnnot = 0;
  const addLine = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    if (w > THIN) return;
    if (Math.abs(y1 - y2) <= 0.5 && Math.abs(x1 - x2) > TOL) segs.push({ o: 'h', a: Math.min(x1, x2), b: Math.max(x1, x2), c: (y1 + y2) / 2 });
    else if (Math.abs(x1 - x2) <= 0.5 && Math.abs(y1 - y2) > TOL) segs.push({ o: 'v', a: Math.min(y1, y2), b: Math.max(y1, y2), c: (x1 + x2) / 2 });
  };
  const scale = () => Math.sqrt(Math.abs(ctm[0] * ctm[3] - ctm[1] * ctm[2])) || 1;
  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i], args = ol.argsArray[i];
    if (fn === OPS.beginAnnotation) { inAnnot++; continue; }
    if (fn === OPS.endAnnotation) { inAnnot = Math.max(0, inAnnot - 1); continue; }
    if (inAnnot) continue;
    if (fn === OPS.save) { stack.push(ctm); lwStack.push(lw); continue; }
    if (fn === OPS.restore) { ctm = stack.pop() || ctm; lw = lwStack.pop() ?? lw; continue; }
    if (fn === OPS.transform) { ctm = mul(args as M, ctm); continue; }
    if (fn === OPS.paintFormXObjectBegin) { stack.push(ctm); lwStack.push(lw); if (Array.isArray(args?.[0]) && args[0].length === 6) ctm = mul(args[0] as M, ctm); continue; }
    if (fn === OPS.paintFormXObjectEnd) { ctm = stack.pop() || ctm; lw = lwStack.pop() ?? lw; continue; }
    if (fn === OPS.setLineWidth) { lw = +args[0] || 0; continue; }
    if (fn === OPS.setGState && Array.isArray(args?.[0])) { for (const kv of args[0]) if (Array.isArray(kv) && kv[0] === 'LW') lw = +kv[1] || 0; continue; }
    if (fn === OPS.constructPath) {
      const ops: number[] = args[0] || [], a: number[] = args[1] || [];
      let j = 0, cx = 0, cy = 0, sx = 0, sy = 0;
      for (const op of ops) {
        if (op === OPS.rectangle) {
          const x = a[j++], y = a[j++], w = a[j++], h = a[j++];
          const [X1, Y1] = ap(ctm, x, y), [X2, Y2] = ap(ctm, x + w, y + h);
          path.push({ x1: Math.min(X1, X2), y1: Math.min(Y1, Y2), x2: Math.max(X1, X2), y2: Math.max(Y1, Y2), rect: true });
          cx = sx = x; cy = sy = y;
        } else if (op === OPS.moveTo) { cx = sx = a[j++]; cy = sy = a[j++]; }
        else if (op === OPS.lineTo) {
          const x = a[j++], y = a[j++];
          const [X1, Y1] = ap(ctm, cx, cy), [X2, Y2] = ap(ctm, x, y);
          path.push({ x1: X1, y1: Y1, x2: X2, y2: Y2, rect: false });
          cx = x; cy = y;
        } else if (op === OPS.curveTo) { j += 4; cx = a[j++]; cy = a[j++]; }
        else if (op === OPS.curveTo2 || op === OPS.curveTo3) { j += 2; cx = a[j++]; cy = a[j++]; }
        else if (op === OPS.closePath) {
          const [X1, Y1] = ap(ctm, cx, cy), [X2, Y2] = ap(ctm, sx, sy);
          path.push({ x1: X1, y1: Y1, x2: X2, y2: Y2, rect: false });
          cx = sx; cy = sy;
        }
      }
      continue;
    }
    const stroke = fn === OPS.stroke || fn === OPS.closeStroke || fn === OPS.fillStroke || fn === OPS.eoFillStroke || fn === OPS.closeFillStroke || fn === OPS.closeEOFillStroke;
    const fill = fn === OPS.fill || fn === OPS.eoFill;
    if (stroke || fill || fn === OPS.endPath) {
      if (stroke) {
        const w = lw * scale();
        for (const p of path) {
          if (p.rect) { addLine(p.x1, p.y1, p.x2, p.y1, w); addLine(p.x1, p.y2, p.x2, p.y2, w); addLine(p.x1, p.y1, p.x1, p.y2, w); addLine(p.x2, p.y1, p.x2, p.y2, w); }
          else addLine(p.x1, p.y1, p.x2, p.y2, w);
        }
      } else if (fill) {
        // 细长的填充矩形 = 画成色块的边框线（Word / WPS 导出的 PDF 常这样画）
        for (const p of path) {
          if (!p.rect) continue;
          const w = p.x2 - p.x1, h = p.y2 - p.y1;
          if (h <= THIN && w > TOL * 2) segs.push({ o: 'h', a: p.x1, b: p.x2, c: (p.y1 + p.y2) / 2 });
          else if (w <= THIN && h > TOL * 2) segs.push({ o: 'v', a: p.y1, b: p.y2, c: (p.x1 + p.x2) / 2 });
        }
      }
      path = [];
    }
  }
  return segs;
}

/** 同一条直线上相接 / 重叠的线段合并 */
function merge(segs: Seg[]): Seg[] {
  const out: Seg[] = [];
  const sorted = [...segs].sort((p, q) => p.c - q.c || p.a - q.a);
  for (const s of sorted) {
    const last = out.find((o) => Math.abs(o.c - s.c) <= 1 && s.a <= o.b + TOL && s.b >= o.a - TOL);
    if (last) { last.a = Math.min(last.a, s.a); last.b = Math.max(last.b, s.b); last.c = (last.c + s.c) / 2; }
    else out.push({ ...s });
  }
  return out;
}

const uniq = (vs: number[]) => { const out: number[] = []; for (const v of [...vs].sort((a, b) => a - b)) if (!out.length || v - out[out.length - 1] > TOL) out.push(v); return out; };

/** 把线段连成网格。至少 2 行 × 2 列才算表格（单个方框、分隔线、下划线都不算）。 */
export function findGrids(raw: Seg[]): Grid[] {
  const hs = merge(raw.filter((s) => s.o === 'h')), vs = merge(raw.filter((s) => s.o === 'v'));
  if (hs.length < 2 || vs.length < 2) return [];
  // 横线和竖线相交就连在一起：并查集分组
  const all = [...hs, ...vs];
  const par = all.map((_, i) => i);
  const find = (i: number): number => (par[i] === i ? i : (par[i] = find(par[i])));
  hs.forEach((h, i) => vs.forEach((v, k) => {
    if (v.c >= h.a - TOL && v.c <= h.b + TOL && h.c >= v.a - TOL && h.c <= v.b + TOL) par[find(i)] = find(hs.length + k);
  }));
  const groups = new Map<number, Seg[]>();
  all.forEach((s, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)!).push(s); });
  const grids: Grid[] = [];
  for (const g of groups.values()) {
    const H = g.filter((s) => s.o === 'h'), V = g.filter((s) => s.o === 'v');
    if (H.length < 2 || V.length < 2) continue;
    const x1 = Math.min(...V.map((v) => v.c)), x2 = Math.max(...V.map((v) => v.c));
    const y1 = Math.min(...H.map((h) => h.c)), y2 = Math.max(...H.map((h) => h.c));
    const width = x2 - x1;
    if (width < 20 || y2 - y1 < 8) continue;
    // 行边界：横线覆盖了表格一半以上宽度的才算（部分横线 = 跨行合并的格子，不切行）
    const cover = (y: number) => H.filter((h) => Math.abs(h.c - y) <= TOL).reduce((n, h) => n + Math.min(h.b, x2) - Math.max(h.a, x1), 0);
    const ys = uniq(H.map((h) => h.c)).filter((y) => cover(y) >= width * 0.5).sort((a, b) => b - a);
    if (ys.length < 3) continue;
    const xsAll = uniq(V.map((v) => v.c));
    const rows: GridRow[] = [];
    for (let r = 0; r + 1 < ys.length; r++) {
      const top = ys[r], bottom = ys[r + 1], mid = (top + bottom) / 2;
      // 这一行里真的有竖线经过的列边界（缺线 = 横向合并的格子）
      const xs = xsAll.filter((x) => V.some((v) => Math.abs(v.c - x) <= TOL && v.a <= mid + TOL && v.b >= mid - TOL));
      const cols: [number, number][] = [];
      for (let c = 0; c + 1 < xs.length; c++) cols.push([xs[c], xs[c + 1]]);
      if (cols.length) rows.push({ top, bottom, cols });
    }
    if (rows.length < 2 || Math.max(...rows.map((r) => r.cols.length)) < 2) continue;
    grids.push({ x1, x2, y1, y2, rows });
  }
  return grids;
}

/** 点落在哪个格子里：[网格序号, 行, 列]；不在任何表格里返回 null */
export function cellAt(grids: Grid[], x: number, y: number): [number, number, number] | null {
  for (let g = 0; g < grids.length; g++) {
    const G = grids[g];
    if (x < G.x1 - 1 || x > G.x2 + 1 || y < G.y1 - 1 || y > G.y2 + 1) continue;
    for (let r = 0; r < G.rows.length; r++) {
      const R = G.rows[r];
      if (y > R.top + 1 || y < R.bottom - 1) continue;
      for (let c = 0; c < R.cols.length; c++) if (x >= R.cols[c][0] - 1 && x <= R.cols[c][1] + 1) return [g, r, c];
    }
  }
  return null;
}
