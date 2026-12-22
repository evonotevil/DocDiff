// 2.0.6（R7）：首页「新比较」和记录卡之间上下调高。平时看不见，鼠标移到缝上或键盘聚焦才出现。
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../lib/i18n';

export const DROP_DEF = 152;   // 放置区默认高
export const DROP_MIN = 88;    // 最矮：收成一行小卡
const DROP_SNAP = 120;         // 低于它就收成小卡
const STICK = 8;               // 离默认高度这么近时吸上去
const REC_MIN = 220;           // 记录卡至少留这么高（页签 + 3 行）
const KEY = 'docdiff.homeDrop';
const ANIM = 240;              // 比 --dur-advance 略长，过渡放完再摘类名

const load = () => { try { const n = Number(localStorage.getItem(KEY)); return n >= DROP_MIN && n < 5000 ? n : DROP_DEF; } catch { return DROP_DEF; } };
const save = (n: number) => { try { localStorage.setItem(KEY, String(n)); } catch {} };
/** 把想要的高度落到允许的值上 */
const settle = (n: number, max: number) => {
  const v = Math.min(n, max);
  if (v < DROP_SNAP) return DROP_MIN;
  return Math.abs(v - DROP_DEF) < STICK && max >= DROP_DEF ? DROP_DEF : Math.round(v);
};

/** 首页高度：want 是用户拖的、记在本机；窗口放不下时只临时压低，不改 want */
export function useHomeSplit() {
  const [el, ref] = useState<HTMLElement | null>(null);
  const [want, setWant] = useState(load);
  const [max, setMax] = useState(5000);
  const [anim, setAnim] = useState(false);
  const timer = useRef<any>(0);
  useLayoutEffect(() => {
    if (!el) return;
    const card = el.querySelector<HTMLElement>('.mod-new');
    if (!card) return;
    const measure = () => {
      const drops = card.querySelector<HTMLElement>('.drops');
      if (!drops) return;
      const cs = getComputedStyle(el);
      const room = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.rowGap || '0');
      setMax(Math.max(DROP_MIN, Math.floor(room - REC_MIN - (card.offsetHeight - drops.offsetHeight))));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el); ro.observe(card);
    return () => ro.disconnect();
  }, [el]);
  const h = settle(want, max);
  const glide = useCallback(() => { setAnim(true); clearTimeout(timer.current); timer.current = setTimeout(() => setAnim(false), ANIM); }, []);
  const compact = h < DROP_SNAP;
  const style = { '--drop-h': `${h}px`, '--drop-k': Math.max(0, Math.min(1, (h - DROP_DEF) / 128)) } as React.CSSProperties;
  return { ref, h, max, compact, anim, style, setWant, glide };
}

export function SplitHandle({ h, max, setWant, glide }: { h: number; max: number; setWant: (n: number) => void; glide: () => void }) {
  const [on, setOn] = useState(false);
  const from = useRef({ y: 0, h: 0, last: 0 });
  const go = (n: number, smooth: boolean) => { const v = settle(n, max); if (smooth) glide(); setWant(v); save(v); };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = { y: e.clientY, h, last: h };
    setOn(true);
  };
  const move = (e: React.PointerEvent) => {
    if (!on) return;
    const v = settle(from.current.h + e.clientY - from.current.y, max);
    if (v === from.current.last) return;
    // 跟手时不加过渡；只有收成小卡 / 从小卡展开这一下跳得远，过渡到位
    if ((v < DROP_SNAP) !== (from.current.last < DROP_SNAP)) glide();
    from.current.last = v;
    setWant(v);
  };
  const up = () => { if (on) { setOn(false); save(from.current.last); } };
  const key = (e: React.KeyboardEvent) => {
    const small = h < DROP_SNAP;
    const to = e.key === 'ArrowDown' ? (small ? DROP_SNAP : h + 16) : e.key === 'ArrowUp' ? h - 16 : e.key === 'Home' ? DROP_MIN : e.key === 'End' ? max : e.key === 'Enter' ? DROP_DEF : null;
    if (to === null) return;
    e.preventDefault(); e.stopPropagation();
    // 方向键一格 16，不被默认高度的吸附卡住；离开默认高度时直接用算出来的值
    if (e.key.startsWith('Arrow') && to >= DROP_SNAP) { const v = Math.min(to, max); setWant(v); save(v); } else go(to, true);
  };
  return (
    <div className={`split-handle${on ? ' on' : ''}`} role="separator" aria-orientation="horizontal" tabIndex={0}
      aria-label={t('调整新比较和记录的高度')} aria-valuenow={h} aria-valuemin={DROP_MIN} aria-valuemax={max}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
      onDoubleClick={() => go(DROP_DEF, true)} onKeyDown={key}><i /></div>
  );
}
