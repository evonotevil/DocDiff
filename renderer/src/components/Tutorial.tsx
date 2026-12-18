// 2.0.3：新手教程（1 分钟学会 DocDiff）。左边章节目录，右边舞台；和「往来稿 / 模板怎么用」同一套舞台（Demo.tsx 的 Stage）。
// 场景里放的是应用里的真组件：首页拖放区、文件片、侧栏模式项、富文本 / 纯文本 / 修订视图、差异清单、筛选、审阅栏、批注卡、导出选项……
// 文档和差异也是真的：打开教程时把内置的示例合同（samples/示例合同_v1 / v2）读进来，用比较引擎算一次。
// 场景只是演示：不能点（pointer-events: none），不影响用户自己的比较、设置和审阅记录。
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { t, isEn } from '../lib/i18n';
import type { DocModel, FileInfo } from '../lib/model';
import { compareBlocks, docPlainText } from '../lib/model';
import { loadDoc } from '../lib/load';
import { diffDocsSec, linesToBlocks, type DiffResult, type Change } from '../lib/engine';
import { clauseMap, rowClauses, detectRisks, defaultKeywords, type Risk } from '../lib/insight';
import { buildThreads, cmView, type CmThread } from '../lib/comments';
import type { DecMap, Verdict } from '../lib/review';
import { Modal } from './Modal';
import { Mascot, Bubble } from './Mascot';
import { Stage, STEP_MS, reduce, type Beat, type Step } from './Demo';
import { DropZone, FilePill, ModeItem, ReviewBar, UndoToastView, DoneStats } from './Shell';
import { ChangeList } from './ChangeList';
import { FilterChips, ScopeBody, type Filter } from './Panels';
import { scopeInfo } from '../lib/scope';
import { Notice } from './Panel';
import { CommentCard, type CardActs } from './Comments';
import { OptionCard, Textarea } from './Form';
import { Switch, Kbd } from './ui';
import { DraftChip } from './DraftChip';
import { RichView } from '../views/RichView';
import { PlainView } from '../views/PlainView';
import { RedlineView } from '../views/RedlineView';
import * as I from './icons';

const SW = 1200, SH = 675;
const OURS = '星河科技法务部';

// ---------- 示例数据：只算一次 ----------
interface TutData {
  A: DocModel; B: DocModel; res: DiffResult; plain: { a: ReturnType<typeof linesToBlocks>; b: ReturnType<typeof linesToBlocks>; res: DiffResult };
  opts: any; changes: Change[]; clauses: Map<number, string | null>; risks: Map<number, Risk>; threads: CmThread[];
}
let cache: Promise<TutData> | null = null;
async function sample(name: string): Promise<FileInfo> {
  const r = await fetch(`samples/${encodeURIComponent(name)}`);
  const data = new Uint8Array(await r.arrayBuffer());
  return { path: '', name, ext: 'docx', size: data.length, mtime: 0, birthtime: 0, data };
}
function loadData(): Promise<TutData> {
  if (cache) return cache;
  cache = (async () => {
    const [a0, b0] = await Promise.all([loadDoc(await sample('示例合同_v1.docx')), loadDoc(await sample('示例合同_v2.docx'))]);
    const A = { ...a0, blocks: compareBlocks(a0) }, B = { ...b0, blocks: compareBlocks(b0) };
    const opts = { ignoreCase: false, ignoreWhitespace: true, precision: 'word' as const, formatting: true, detectMoves: true, normPunct: false, normQuotes: true };
    const res = diffDocsSec(A.blocks, B.blocks, { ...opts, mergeParas: true });
    const pa = linesToBlocks(docPlainText(a0)), pb = linesToBlocks(docPlainText(b0));
    const pres = diffDocsSec(pa, pb, { ...opts, formatting: false, keepEmpty: true });
    const clauses = clauseMap(res, A.blocks, B.blocks);
    const risks = new Map(detectRisks(res, clauses, { money: true, date: true, keywords: defaultKeywords(isEn()) }).map((r) => [r.cid, r]));
    let threads: CmThread[] = [];
    try { threads = buildThreads(A, B, res, { ours: [OURS], reviewer: t('我'), overrides: {}, rowClause: rowClauses(res, A.blocks, B.blocks) } as any); } catch {}
    return { A, B, res, opts, plain: { a: pa, b: pb, res: pres }, changes: res.changes, clauses, risks, threads };
  })();
  cache.catch(() => { cache = null; });
  return cache;
}

// ---------- 章节和节拍 ----------
interface Chapter { title: string; steps: () => Step[] }
const CHAPTERS: Chapter[] = [
  { title: '开始比较', steps: () => [
    { cap: t('① 把原始文件和修改后的文件分别拖进来'), beats: [
      { at: 0, s: 'empty' }, { at: 600, s: 'drag0', target: '.tut-ghost-a', drag: true }, { at: 1500, s: 'drag1', target: '.drops .drop:first-child', drag: true },
      { at: 3000, s: 'a' }, { at: 3700, s: 'drag2', target: '.tut-ghost-b', drag: true }, { at: 4600, s: 'drag3', target: '.drops .drop:last-child', drag: true }, { at: 6000, s: 'ab', zoom: '.drops' }] },
    { cap: t('② 没有文件？粘贴文字，或者用示例合同试一下'), beats: [
      { at: 0, s: 'a' }, { at: 700, s: 'a', target: '.drops .drop:last-child .acts .btn:last-child' }, { at: 1700, s: 'a', target: '.drops .drop:last-child .acts .btn:last-child', click: true },
      { at: 2300, s: 'paste', target: '.tut-paste textarea', zoom: '.tut-paste' }, { at: 4600, s: 'paste2', target: '.tut-paste .btn.primary', zoom: '.tut-paste', key: true }, { at: 5800, s: 'paste2', target: '.tut-paste .btn.primary', click: true },
      { at: 6400, s: 'empty', target: '.mod-new .mod-h .btn' }] },
    { cap: t('③ 点「开始比较」；比较哪些内容，在比较范围里看'), beats: [
      { at: 0, s: 'ab' }, { at: 700, s: 'ab', target: '.new-cta .btn.primary' }, { at: 1900, s: 'ab', target: '.new-cta .btn.primary', click: true },
      { at: 2600, s: 'cmp' }, { at: 3800, s: 'scope', target: '.tut-scope', zoom: '.tut-scope' }] },
  ] },
  { title: '看差异', steps: () => [
    { cap: t('① 两栏对照：红色是删掉的，绿色是新加的'), beats: [{ at: 0, s: 'rich' }, { at: 900, s: 'rich', zoom: '.center', target: '.center ins' }, { at: 4200, s: 'rich', zoom: '.center', target: '.center del' }] },
    { cap: t('② 右边是差异清单；按 J / K 跳到下一处、上一处'), beats: [{ at: 0, s: 'j0', target: '.insp .drow:nth-of-type(1)', zoom: '.insp' }, { at: 1800, s: 'j1', target: '.insp .tut-keys' }, { at: 3400, s: 'j2', target: '.insp .tut-keys' }, { at: 5000, s: 'j3' }] },
    { cap: t('③ 按类型筛选，或者打开「只看变化」'), beats: [{ at: 0, s: 'rich', target: '.insp .chips button:nth-child(2)', zoom: '.insp' }, { at: 1500, s: 'f-ins', target: '.insp .chips button:nth-child(2)', click: true, zoom: '.insp' }, { at: 3800, s: 'f-ins', target: '.tut-only' }, { at: 5000, s: 'only', target: '.tut-only', click: true, key: true }] },
    { cap: t('④ 换成纯文本、修订或图像视图；⌘F 查找'), beats: [{ at: 0, s: 'rich', target: '.nav .nav-item:nth-child(2)' }, { at: 1200, s: 'plain', target: '.nav .nav-item:nth-child(2)', click: true }, { at: 4000, s: 'plain-find', target: '.tut-find', zoom: '.tut-find' }] },
  ] },
  { title: '审阅和批注', steps: () => [
    { cap: t('① 修订审阅：A 接受 · R 拒绝 · H 待议，自动跳到下一处'), beats: [{ at: 0, s: 'r0', zoom: '.review-bar' }, { at: 900, s: 'r0', target: '.review-bar .btn.primary', zoom: '.review-bar' }, { at: 2200, s: 'r0-fb', target: '.review-bar .btn.primary', click: true, zoom: '.review-bar', key: true }, { at: 2420, s: 'r1', zoom: '.review-bar' }, { at: 4400, s: 'r1', target: '.review-bar .btn.red', zoom: '.review-bar' }, { at: 5600, s: 'r1-fb', target: '.review-bar .btn.red', click: true, zoom: '.review-bar' }, { at: 5820, s: 'r2', zoom: '.review-bar' }] },
    { cap: t('② 刚决定的那一处闪一下；按错了按 U 撤销'), beats: [{ at: 0, s: 'r2-just', zoom: '.insp' }, { at: 1800, s: 'r2-undo', target: '.toast-btn', key: true }, { at: 3200, s: 'r2-undo', target: '.toast-btn', click: true }, { at: 3800, s: 'r1', zoom: '.review-bar' }] },
    { cap: t('③ 按 N 写备注，会写进 Word 批注；双方原有的批注点开能回复'), beats: [{ at: 0, s: 'r1', target: '.rb-note input', zoom: '.review-bar' }, { at: 1200, s: 'note', target: '.rb-note input', zoom: '.review-bar' }, { at: 3600, s: 'cm', target: '.tut-cm', zoom: '.tut-cm' }] },
    { cap: t('④ 审完了，看看总结'), beats: [{ at: 0, s: 'done' }, { at: 900, s: 'done', zoom: '.tut-done' }] },
  ] },
  { title: '交付结果', steps: () => [
    { cap: t('① 点「生成审阅稿」：在对方文件旁边写好修订和批注，之后自动同步'), beats: [{ at: 0, s: 'r2', target: '.tb-start', zoom: '.tbar' }, { at: 1400, s: 'r2', target: '.tb-start', click: true, zoom: '.tbar' }, { at: 2000, s: 'draft', target: '.draft-chip', zoom: '.tbar' }, { at: 3400, s: 'draft-tip', zoom: '.tut-tip' }] },
    { cap: t('② 也可以导出：修订稿、存档、比对报告'), beats: [{ at: 0, s: 'r2', target: '.tb-export' }, { at: 1000, s: 'r2', target: '.tb-export', click: true }, { at: 1600, s: 'exp0', zoom: '.tut-export' }, { at: 3400, s: 'exp0', target: '.tut-export .opt-card:nth-child(3)', zoom: '.tut-export' }, { at: 4400, s: 'exp2', target: '.tut-export .opt-card:nth-child(3)', click: true, zoom: '.tut-export' }] },
    { cap: t('③ 复制摘要发给同事；对方再发来新版本，看看往来稿和模板'), beats: [{ at: 0, s: 'r2', target: '.tb-copy' }, { at: 1200, s: 'copied', target: '.tb-copy', key: true }, { at: 3400, s: 'next', zoom: '.tut-next' }] },
  ] },
];
const chSteps = CHAPTERS.map((c) => c.steps);

// ---------- 弹窗 ----------
export function TutorialDialog({ onClose, onDemo }: { onClose: () => void; onDemo: (k: 'lib' | 'tpl') => void }) {
  const chapters = useMemo(() => CHAPTERS.map((c) => ({ title: t(c.title), steps: c.steps() })), []);
  const still = reduce();
  const [ch, setCh] = useState(0);
  const [ms, setMs] = useState(0);
  const [playing, setPlaying] = useState(!still);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [data, setData] = useState<TutData | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadData().then(setData, () => setErr(true)); }, []);
  const steps = chapters[ch].steps;
  const total = steps.length * STEP_MS;
  const msRef = useRef(0); msRef.current = ms;
  useEffect(() => {
    if (!playing || !data) return;
    const t0 = performance.now(), base = msRef.current;
    let raf = 0;
    const tick = (now: number) => { setMs(Math.min(total, base + Math.max(0, now - t0))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total, ch, !!data]);
  // 一章播完：打勾，自动进下一章；最后一章停住
  useEffect(() => {
    if (ms < total) return;
    setSeen((s) => new Set(s).add(ch));
    if (ch < chapters.length - 1 && playing) { setCh(ch + 1); setMs(0); msRef.current = 0; }
    else setPlaying(false);
  }, [ms, total]);
  const si = Math.max(0, Math.min(steps.length - 1, Math.floor(ms / STEP_MS)));
  const local = still ? STEP_MS : ms - si * STEP_MS;
  const beats = steps[si].beats;
  const keyAt = beats.findIndex((b) => b.key);
  const bi = still && keyAt >= 0 ? keyAt : beats.reduce((k, b, i) => (local >= b.at ? i : k), 0);
  const beat: Beat = beats[bi];
  const restart = (c: number, to: number) => { setPlaying(false); setCh(c); setMs(to); msRef.current = to; if (!still) requestAnimationFrame(() => setPlaying(true)); };
  const goStep = (i: number) => restart(ch, i * STEP_MS);
  const goCh = (c: number) => restart(c, 0);
  const last = ch === chapters.length - 1 && ms >= total;
  // 键盘：← / → 上一步、下一步（跨章），空格暂停
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); if (si < steps.length - 1) goStep(si + 1); else if (ch < chapters.length - 1) goCh(ch + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (si > 0) goStep(si - 1); else if (ch > 0) restart(ch - 1, (chapters[ch - 1].steps.length - 1) * STEP_MS); }
      else if (e.key === ' ' && !still) { e.preventDefault(); if (ms >= total) goStep(0); else setPlaying((p) => !p); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  return (
    <Modal title={t('1 分钟学会 DocDiff')} mood="happy" onClose={onClose} className="tut-dlg">
      <div className="tut-body">
        <nav className="tut-toc" aria-label={t('章节')}>
          {chapters.map((c, i) => (
            <button key={i} type="button" className={`tut-ch${i === ch ? ' on' : ''}${seen.has(i) && i !== ch ? ' done' : ''}`} aria-current={i === ch ? 'step' : undefined} onClick={() => goCh(i)}>
              <span className="nb" aria-hidden="true">{seen.has(i) && i !== ch ? '✓' : i + 1}</span>
              <span className="tx"><b>{c.title}</b><small>{t('{n} 步 · 约 {s} 秒', { n: c.steps.length, s: (c.steps.length * STEP_MS) / 1000 })}</small></span>
            </button>
          ))}
          <span className="grow" />
          <p className="tut-toc-hint">{t('看完一章自动进下一章，也可以从任意一章开始。')}</p>
        </nav>
        <div className="tut-main">
          {data ? (
            <Stage step={si} beat={beat} still={still} w={SW} h={SH} sceneKey={`${ch}`} ghost={beat.s === 'drag0' || beat.s === 'drag1' ? '示例合同_v1.docx' : '示例合同_v2.docx'}
              scene={(st, s) => <Scene ch={ch} step={st} s={s} d={data} />} />
          ) : (
            <div className="demo-stage tut-loading" style={{ aspectRatio: `${SW} / ${SH}` }}>{err ? t('示例文件没能打开') : <span className="spin-dot" aria-label={t('正在准备…')} />}</div>
          )}
          <p className="demo-cap" aria-live="polite">{steps[si].cap}</p>
        </div>
      </div>
      <div className="demo-ctl tut-ctl">
        <div className="demo-dots" role="tablist" aria-label={t('步骤')}>
          {steps.map((s, i) => <button key={i} type="button" role="tab" aria-selected={i === si} className={i === si ? 'on' : ''} onClick={() => goStep(i)} aria-label={s.cap} title={s.cap} />)}
          <span className="n">{t('第 {c} 章 · {i} / {n}', { c: ch + 1, i: si + 1, n: steps.length })}</span>
        </div>
        <span className="grow" />
        {last && <>
          <button type="button" className="btn sm blue" onClick={() => onDemo('lib')}>{t('看往来稿怎么用')}</button>
          <button type="button" className="btn sm blue" onClick={() => onDemo('tpl')}>{t('看模板怎么用')}</button>
        </>}
        {!still && <button type="button" className="btn sm icon" onClick={() => { if (ms >= total) goStep(0); else setPlaying(!playing); }} aria-label={playing ? t('暂停') : t('播放')} title={playing ? t('暂停') : t('播放')}>{playing ? <I.IconPause /> : <I.IconPlay />}</button>}
        <button type="button" className="btn sm icon" onClick={() => goStep(0)} aria-label={t('重播这一章')} title={t('重播这一章')}><I.IconReplay /></button>
      </div>
    </Modal>
  );
}

// ---------- 场景 ----------
const noop = () => {};
const ACTS: CardActs = { reviewer: '', replyOf: () => undefined, onReply: noop, onOwner: noop, onAddMember: noop, onDrop: noop, dropped: () => false, isOurs: (n) => n === OURS };

function Scene({ ch, step, s, d }: { ch: number; step: number; s: string; d: TutData }) {
  if (ch === 0) return <HomeScene step={step} s={s} d={d} />;
  return <AppScene ch={ch} step={step} s={s} d={d} />;
}

function HomeScene({ step, s, d }: { step: number; s: string; d: TutData }) {
  const a = s === 'a' || s === 'drag2' || s === 'drag3' || s === 'ab' || s === 'paste' || s === 'paste2' || s === 'cmp' || s === 'scope';
  const b = s === 'ab' || s === 'cmp' || s === 'scope';
  if (s === 'cmp' || s === 'scope') return <AppScene ch={1} step={0} s={s === 'scope' ? 'scope' : 'rich'} d={d} />;
  return (
    <div className="app home fit tut-home">
      <main className="home-main">
        {/* 2.0.5：和首页一样——对对在示例按钮左边，气泡说下一步 */}
        <section className="mod-card mod-new">
          <div className="mod-h"><span className="mod-illo"><I.IlloNew /></span><h1>{t('新比较')}</h1><span className="mod-sub fmt">{t('支持 Word（.docx）、PDF、TXT')}</span><span className="grow" />
            <div className="home-peek inline mini"><div className="peek-clip"><div className="peek-body"><Mascot size={36} mood={a && b ? 'cheer' : undefined} /></div></div>
              <Bubble text={a && b ? t('齐了！按 Enter 开始') : a ? t('还差一份{s}', { s: t('修改后文档') }) : t('可以一次拖入两份文件')} /></div>
            <button className="btn sm">{a && b ? t('清空重选') : a ? t('补上{s}', { s: t('修改后文档') }) : t('用示例合同试一下')}</button></div>
          <div className="mod-b">
            <div className="drops tall">
              <DropZone side={0} tall doc={a ? d.A : null} loading={false} error={null} over={s === 'drag1'} onOpen={noop} onFiles={noop} onClear={noop} onPaste={noop} />
              <div className="vs"><span className="btn plain icon vs-ic"><I.IconSwap /></span></div>
              <DropZone side={1} tall doc={b ? d.B : null} loading={false} error={null} over={s === 'drag3'} onOpen={noop} onFiles={noop} onClear={noop} onPaste={noop} />
            </div>
            <div className="new-cta">
              <button className="btn primary big" disabled={!(a && b)}>{t('开始比较')}</button>
            </div>
          </div>
        </section>
      </main>
      <span className="tut-anchor tut-ghost-a" style={{ left: 120, top: 600 }} />
      <span className="tut-anchor tut-ghost-b" style={{ left: 980, top: 600 }} />
      {(s === 'paste' || s === 'paste2') && (
        <div className="modal tut-paste" role="presentation">
          <div className="modal-head"><h2>{t('粘贴{s}的文字', { s: t('修改后文档') })}</h2></div>
          <div className="modal-body"><p>{t('直接粘贴从网页、邮件、聊天软件里复制的内容。')}</p>
            <Textarea readOnly value={s === 'paste2' ? t('甲方应在收到发票后十五日内付款。') : ''} placeholder={t('在这里粘贴…（{k}）', { k: '⌘V' })} /></div>
          <div className="acts"><button className="btn plain">{t('取消')}</button><button className="btn primary" disabled={s !== 'paste2'}>{t('使用这段文字')}</button></div>
        </div>
      )}
    </div>
  );
}

/** 比较结果页（缩小的真界面）。ch：1 看差异，2 审阅，3 交付 */
function AppScene({ ch, step, s, d }: { ch: number; step: number; s: string; d: TutData }) {
  const review = ch >= 2;
  const tab = review ? 2 : s.startsWith('plain') ? 1 : 0;
  const changes = d.changes;
  // 演示用的几处：第 1、2、3 处
  const c0 = changes[0], c1 = changes[1] ?? changes[0], c2 = changes[2] ?? c1;
  // 审阅进度：r0 第 1 处未决定；r1 第 1 处接受、在第 2 处；r2 第 2 处拒绝、在第 3 处；done 全部决定
  const dec: DecMap = {};
  const mk = (v: Verdict) => ({ v, by: t('我'), at: 0 });
  const stage = s.replace(/-.*$/, '');
  const S1 = ['r0-fb', 'r1', 'r1-fb', 'note', 'cm'], S2 = ['r1-fb', 'r2', 'r2-just', 'r2-undo', 'draft', 'draft-tip', 'exp0', 'exp2', 'copied', 'next'];
  if (S1.includes(s) || S2.includes(s)) dec[c0.id] = mk('a');
  if (S2.includes(s)) dec[c1.id] = mk('r');
  if (s === 'done' || ch === 3) changes.forEach((c, i) => { if (!dec[c.id]) dec[c.id] = mk(i % 5 === 3 ? 'h' : i % 4 === 2 ? 'r' : 'a'); });
  if (s === 'note') dec[c1.id] = { ...(dec[c1.id] || {}), note: t('请对方确认付款节点') } as any;
  const sel = !review ? (s === 'j1' ? c1.id : s === 'j2' || s === 'j3' ? c2.id : c0.id) : stage === 'r0' ? c0.id : stage === 'r1' || s === 'note' || s === 'cm' ? c1.id : c2.id;
  void stage;
  const fb: Verdict | null = s === 'r0-fb' ? 'a' : s === 'r1-fb' ? 'r' : null;
  const just = s === 'r2-just' ? c1.id : null;
  const filter: Filter = s === 'f-ins' || s === 'only' ? 'ins' : 'all';
  const shown = filter === 'all' ? changes : changes.filter((c) => c.kind === filter);
  const idx = changes.findIndex((c) => c.id === sel);
  const cur = changes[idx] ?? null;
  const decided = changes.filter((c) => dec[c.id]?.v).length;
  const cmRed = useMemo(() => (d.threads.length ? cmView(d.res, d.threads, 'redline') : undefined), [d]);
  const cmRich = useMemo(() => (d.threads.length ? cmView(d.res, d.threads, 'rich') : undefined), [d]);
  const redRef = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const view = tab === 1 ? <PlainView A={d.plain.a} B={d.plain.b} res={d.plain.res} selCid={null} onSel={noop} layout="split" wrap hideUnchanged={false} />
    : tab === 2 ? <RedlineView A={d.A} B={d.B} res={d.res} selCid={sel} onSel={noop} decisions={dec} innerRef={redRef} cm={cmRed} />
    : <RichView A={d.A} B={d.B} res={d.res} selCid={sel} onSel={noop} hideUnchanged={s === 'only'} cm={cmRich} toolsSlot={setSlot} />;
  const draftState = s.startsWith('draft') ? { s: 'saved' as const, path: '/示例合同_v2_审阅稿.docx', at: Date.now(), unwritten: [], prior: 0 } : { s: 'none' as const, unwritten: [], prior: 0 };
  const th = d.threads.find((x) => !x.resolved) ?? d.threads[0];
  return (
    <div className="app shell tut-shell">
      <nav className="nav">
        <div className="nav-list">{[0, 1, 2, 3, 4].map((i) => <ModeItem key={i} i={i} on={tab === i} count={i < 3 ? [i === 1 ? d.plain.res.changes.length : changes.length, ''] : undefined} />)}</div>
        <div className="spacer" />
      </nav>
      <header className="tbar" data-level="2">
        <FilePill side={0} doc={d.A} onOpen={noop} onFiles={noop} changed={false} />
        <span className="ibtn"><I.IconSwap /></span>
        <FilePill side={1} doc={d.B} onOpen={noop} onFiles={noop} changed={false} />
        <div className="tb-mid">
          {review ? <><div className="tb-prog"><i style={{ width: `${(decided / changes.length) * 100}%` }} /></div><span className="tb-pos">{decided} / {changes.length}</span></>
            : <span className="tb-pos">{t('第 {i} / {n} 处', { i: idx + 1, n: shown.length })}</span>}
        </div>
        <span className="tb-grow" />
        <button type="button" className="btn tb-copy"><I.IconCopy /><span className="lbl">{t('复制摘要')}</span></button>
        {review && <DraftChip state={draftState as any} sync={{} as any} bPath="" narrow={false} decided={decided} pending={changes.length - decided} finalPattern="" onJump={noop} flash={noop} hideTip />}
        <button type="button" className="btn primary tb-export"><I.IconExport /><span className="lbl">{t('导出')}</span></button>
      </header>
      <main className="center">
        <div className="main">{view}</div>
        {tab === 0 && slot && createPortal(<label className="ch-opt tut-only"><Switch on={s === 'only'} onChange={noop} label={t('只看有变化的段落')} size="sm" />{t('只看变化')}</label>, slot)}
        {review && <ReviewBar collapsed={false} cur={cur} idx={idx} total={changes.length} dec={cur ? dec[cur.id] : undefined} feedback={fb}
          where={cur ? d.clauses.get(cur.id) ?? t('开头部分') : null} note={cur ? dec[cur.id]?.note || '' : ''} reviewer={t('我')} initials={t('我')} />}
      </main>
      <aside className="insp">
        <div className="sh"><span className="t">{t(review ? '修订' : '差异')}</span><span className="cnt">{filter === 'all' ? changes.length : `${shown.length} / ${changes.length}`}</span></div>
        <FilterChips stats={d.res.stats} risks={d.risks.size} comments={d.threads.length} value={filter} onChange={noop} />
        <ChangeList changes={shown} all={changes} sel={sel} onSel={noop} decisions={review ? dec : undefined} clauses={d.clauses} risks={d.risks} just={just} />
        {ch === 1 && step === 1 && <div className="tut-keys"><Kbd>J</Kbd>{t('下一处')}<Kbd>K</Kbd>{t('上一处')}</div>}
      </aside>
      {s === 'plain-find' && <div className="findbar tut-find"><I.IconSearch /><span className="q">{t('付款')}</span><span className="n">1 / 3</span></div>}
      {s === 'scope' && <div className="pop tut-scope"><div className="sh"><span className="t">{t('比较范围')}</span></div><ScopeBody scope={scopeInfo(d.A, d.B, d.opts, d.res)} /></div>}
      {s === 'r2-undo' && <UndoToastView className="toast undo tut-toast" msg={t('已拒绝')} obj={c1.before.slice(0, 16) || c1.after.slice(0, 16)} />}
      {(s === 'cm') && th && <div className="tut-cm"><CommentCard th={th} acts={ACTS} /></div>}
      {s === 'done' && <div className="tut-done mod-card"><h2>{t('这一份审完了')}</h2><DoneStats n={{ a: changes.filter((c) => dec[c.id]?.v === 'a').length, r: changes.filter((c) => dec[c.id]?.v === 'r').length, h: changes.filter((c) => dec[c.id]?.v === 'h').length }} /></div>}
      {s === 'draft-tip' && <div className="tut-tip"><Notice tone="ok" title={t('审阅稿已生成，之后自动同步')}>{t('在对方文件旁边：{f}。用 Word 打开就是你的修订和批注，格式不变。', { f: '示例合同_v2_审阅稿.docx' })}</Notice></div>}
      {(s === 'exp0' || s === 'exp2') && (
        <div className="modal tut-export" role="presentation">
          <div className="modal-head"><h2>{t('导出审阅结果')}</h2></div>
          <div className="modal-body"><div className="opt-cards">
            {([[t('重新排版的修订稿 · Word'), t('所有差异是 Word 修订，你的每个决定是一条批注。')], [t('审阅记录存档 · Word'), t('接受的写成正文，拒绝的恢复原文，待议的仍是修订。')], [t('比对报告 · PDF'), t('需要留意的条款、比对凭证和按条款分组的差异表。')]] as const).map(([ti, de], i) => <OptionCard key={i} checked={s === 'exp2' ? i === 2 : i === 0} onSelect={noop} title={ti}>{de}</OptionCard>)}
          </div></div>
        </div>
      )}
      {s === 'copied' && <div className="toast tut-toast">{t('已复制摘要，可以粘贴到邮件、飞书或文档')}</div>}
      {s === 'next' && (
        <div className="tut-next">
          <div className="mod-card"><I.IlloLib size={64} /><b>{t('往来稿')}</b><span>{t('同一份合同的多轮修改串起来，对方再发来新版本时接着比。')}</span></div>
          <div className="mod-card"><I.IlloTpl size={64} /><b>{t('模板')}</b><span>{t('把标准合同存成模板，对方改稿来了自动认出是在哪一版上改的。')}</span></div>
        </div>
      )}
    </div>
  );
}
