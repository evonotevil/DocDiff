import React, { useEffect, useMemo, useState } from 'react';
import { DropIllo, dPaper, dLine } from './icons';
import { festOn, festLine, festText, firstToday, type Fest, type FestId } from '../lib/mascot/festival';

// ---------- 2.0.9 节日布置（Figma「方案 · 2.0.9」F1–F3）----------
// 只换左边放置区插图里的那枚章：纸、加号、位置、大小都不变。形状和组件库 festival/stamp/* 一致，颜色全部用变量。
const c = (n: string) => `var(--${n})`;
/** 有厚度的一枚章：下面 3px 深一级，上面是正面 */
const Lip = ({ face, lip, children }: { face: string; lip: string; children: React.ReactNode }) => (
  <>
    <g fill={c(lip)} stroke={c(lip)} transform="translate(0 3)">{children}</g>
    <g fill={c(face)} stroke={c(face)}>{children}</g>
  </>
);
const Plus = ({ y, k = 7, ink = 'on-solid' }: { y: number; k?: number; ink?: string }) => <path d={`M${51 - k} ${y}h${2 * k}M51 ${y - k}v${2 * k}`} stroke={c(ink)} strokeWidth="5" strokeLinecap="round" />;
const ring = (n: number, R: number, f: (i: number, x: number, y: number) => string) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return f(i, a, R); }).join('');
const at = (a: number, r: number) => `${(51 + r * Math.cos(a)).toFixed(2)} ${(48 + r * Math.sin(a)).toFixed(2)}`;
const BURST = ring(20, 0, (i, a) => `${i ? 'L' : 'M'}${at(a, i % 2 ? 13 : 18.5)}`) + 'z';
const CAKE = `M${at(-Math.PI / 2 - Math.PI / 12, 15)}` + ring(12, 15, (_, a, r) => `A4.6 4.6 0 0 1 ${at(a + Math.PI / 12, r)}`) + 'z';
const LEAF = 'M43 39.5L51 44.5L59 39.5L69.8 57.2A5.8 5.8 0 0 1 64.8 65H37.2A5.8 5.8 0 0 1 32.2 57.2z';
const BOWL = 'M34 50h34a2 2 0 0 1 2 2c0 8-7 13-19 13s-19-5-19-13a2 2 0 0 1 2-2z';

const STAMP: Record<FestId, React.ReactNode> = {
  christmas: <>
    <path d="M51 36c-3-8-13-9-13-3 0 4 7 4 13 3zM51 36c3-8 13-9 13-3 0 4-7 4-13 3z" fill={c('surface')} stroke={c('feather-lip')} strokeWidth="4" strokeLinejoin="round" />
    <Lip face="feather" lip="feather-lip"><rect x="35" y="36" width="32" height="27" rx="7" stroke="none" /></Lip><Plus y={49.5} />
  </>,
  newYear: <><Lip face="beetle" lip="diff-move-lip"><path d={BURST} strokeWidth="4" strokeLinejoin="round" /></Lip><Plus y={48} /></>,
  springFestival: <>
    <path d="M51 26v6M51 63v6" stroke={c('bee-lip')} strokeWidth="4" strokeLinecap="round" />
    <Lip face="cardinal" lip="cardinal-lip"><rect x="33" y="33" width="36" height="27" rx="13" stroke="none" /></Lip>
    <path d="M44.5 32h13M44.5 62.5h13" stroke={c('bee')} strokeWidth="5" strokeLinecap="round" /><Plus y={47} k={6} ink="bee" />
  </>,
  lantern: <>
    <circle cx="51" cy="42" r="13" {...dPaper} /><path d="M45 40h12M51 34v12" stroke={c('feather')} strokeWidth="5" strokeLinecap="round" />
    <Lip face="macaw" lip="macaw-lip"><path d={BOWL} stroke="none" /></Lip>
  </>,
  dragonBoat: <>
    <path d="M51 34L58 46H44z" fill={c('swan')} stroke={c('swan')} strokeWidth="12" strokeLinejoin="round" /><path d="M51 34L58 46H44z" fill={c('surface')} stroke={c('surface')} strokeWidth="6" strokeLinejoin="round" />
    <Lip face="feather" lip="feather-lip"><path d={LEAF} strokeWidth="2" strokeLinejoin="round" /></Lip><Plus y={55.5} k={6} />
  </>,
  midAutumn: <><Lip face="bee" lip="bee-lip"><path d={CAKE} stroke="none" /></Lip><Plus y={48} ink="bee-lip" /></>,
  halloween: <>
    <path d="M51 35c0-4 1-6 5-8" stroke={c('feather-lip')} strokeWidth="5" strokeLinecap="round" />
    <Lip face="fox" lip="fox-lip"><ellipse cx="42" cy="49" rx="10" ry="13.5" stroke="none" /><ellipse cx="60" cy="49" rx="10" ry="13.5" stroke="none" /><ellipse cx="51" cy="49" rx="10" ry="15" stroke="none" /></Lip><Plus y={49} />
  </>,
};
/** 原始文档插图的节日版：文档 + 节日章。play：章落下来一次 */
export const IlloFest = ({ id, size, play }: { id: FestId; size?: number; play?: boolean }) => (
  <DropIllo size={size}>
    <path d="M19 7h22l14 14v36a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6V13a6 6 0 0 1 6-6z" {...dPaper} />
    <path d="M41 8v8a6 6 0 0 0 6 6h7" {...dPaper} strokeLinecap="round" />
    <path d="M23 30h21M23 39h18M23 48h10" {...dLine} />
    <g className={`fest-stamp${play ? ' play' : ''}`} data-fest={id}>{STAMP[id]}</g>
  </DropIllo>
);

/** 对对的节日气泡：一句话里改一处，用纸上四种差异标记的颜色和线型。读屏只念改好的那句 */
export function FestBubble({ fest, play }: { fest: Fest; play?: boolean }) {
  const m = festLine(fest);
  return (
    <span className={`m-bubble left fest${play ? ' play' : ''}`}>
      <span className="sr-only">{festText(m)}</span>
      <span aria-hidden="true">{m.map(([k, s], i) => k ? <span key={i} className={`fm fm-${k}`}>{s}</span> : <React.Fragment key={i}>{s}</React.Fragment>)}</span>
    </span>
  );
}

const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
/** 今天的节日布置。跨过零点、从后台切回来时重新看一次日期。play：今天第一次在首页看到，放一遍动画 */
export function useFestival(on: boolean, atHome: boolean): { fest: Fest | null; play: boolean } {
  const [day, setDay] = useState(dayKey);
  useEffect(() => {
    let tm: ReturnType<typeof setTimeout>;
    const look = () => { setDay(dayKey()); clearTimeout(tm); const n = new Date(); tm = setTimeout(look, new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1).getTime() - n.getTime()); };
    look();
    window.addEventListener('focus', look); document.addEventListener('visibilitychange', look);
    return () => { clearTimeout(tm); window.removeEventListener('focus', look); document.removeEventListener('visibilitychange', look); };
  }, []);
  const fest = useMemo(() => (on ? festOn() : null), [on, day]);
  const first = useMemo(() => !!fest && atHome && firstToday(fest), [fest, atHome]);
  const [over, setOver] = useState(false);
  useEffect(() => { setOver(false); if (!first) return; const x = setTimeout(() => setOver(true), 2500); return () => clearTimeout(x); }, [first]);
  return { fest, play: first && !over };
}
