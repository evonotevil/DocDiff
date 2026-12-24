// 2.0.3：应用外壳里的几块界面（首页拖放区、文件片、侧栏模式项、审阅栏、撤销提示、审完统计）抽成组件，
// 应用和新手教程 / 说明动画共用同一份，教程里看到的就是真界面。
import React, { useRef, useState } from 'react';
import type { DocModel, FileInfo } from '../lib/model';
import { fmtBytes } from '../lib/model';
import type { Change } from '../lib/engine';
import type { Dec, Verdict } from '../lib/review';
import { t, isEn } from '../lib/i18n';
import { kbd } from '../lib/platform';
import { useDrop } from '../lib/drop';
import { noteText } from '../lib/describe';
import { Notice } from './Panel';
import { Popover, MenuItem } from './Popover';
import { Kbd, splitName, MidName, TypeTag } from './ui';
import { short, KIND_LABEL } from './ChangeList';
import * as I from './icons';
import { IlloFest } from './Festival';
import type { Fest } from '../lib/mascot/festival';

export type Side = 0 | 1;
export const sideLabel = (s: Side) => t(s ? '修改后文档' : '原始文档');
export const docStat = (d: DocModel) => `${d.type.toUpperCase()} · ${fmtBytes(d.file.size)}${d.pageCount ? ` · ${t('{n} 页', { n: d.pageCount })}` : ''}`;

export const MODES = [
  { label: '富文本', icon: <I.ModeRich />, g: <I.GlyphRich />, c: 'macaw' },
  { label: '纯文本', icon: <I.ModePlain />, g: <I.GlyphPlain />, c: 'wolf' },
  { label: '修订审阅', icon: <I.ModeRedline />, g: <I.GlyphRedline />, c: 'bee' },
  { label: '图像', icon: <I.ModeImage />, g: <I.GlyphImage />, c: 'feather' },
  { label: 'OCR 文本', icon: <I.ModeOcr />, g: <I.GlyphOcr />, c: 'beetle' },
  { label: '文件详情', icon: <I.ModeDetails />, g: <I.GlyphDetails />, c: 'fox' },
];

// ---------- 首页组件 ----------
export function DropZone({ side, doc, loading, error, onOpen, onFiles, onClear, onPaste, compact, tall, over, fest, play }: {
  side: Side; doc: DocModel | null; loading: boolean; error: string | null;
  onOpen: () => void; onFiles: (f: FileInfo[]) => void; onClear: () => void; onPaste: () => void;
  /** 老用户首页（beta.7 · H）：一行写清是哪一边 + 两个按钮，约 88 高；整块照旧能拖放 */
  compact?: boolean;
  /** 2.0.4 首页：168 高；空时竖排说明 + 两个按钮，放好后是文件卡（大图标 + 文件名，更换 / 移除在右上角） */
  tall?: boolean;
  /** 说明动画 / 教程里演示「拖进来」时强制显示拖入状态 */
  over?: boolean;
  /** 2.0.9：节日时左边插图换一枚章；play = 今天第一次看到，章落下来一次 */
  fest?: Fest | null; play?: boolean;
}) {
  const d0 = useDrop(onFiles);
  const d = over ? { ...d0, over: true } : d0;
  const paras = doc ? doc.blocks.filter((b) => b.kind === 'tr' || b.runs.length).length : 0;
  const notes = <>
    {doc?.type === 'pdf' && doc.blocks.length === 0 && <Notice tone="warn" className="stack dz-note" title={t('没读到文字，可能是扫描件。')}>{t('比较后用「OCR 文本」或「图像」模式。')}</Notice>}
    {error && <Notice tone="err" className="stack dz-note" title={error} />}
  </>;
  if (tall) return (
    <div className={`drop tall ${d.over ? 'over' : ''} ${doc ? 'filled' : ''}`} {...d.props}>
      {loading ? <><div className="spinner" /><div className="hint">{t('正在读取…')}</div></>
        : doc ? <>
          <div className="dz-top">
            <span className="label">{sideLabel(side)}</span><span className="grow" />
            <button type="button" className="btn sm plain icon" onClick={onOpen} title={t('更换')} aria-label={`${t('更换')} · ${sideLabel(side)}`}><I.IconRefresh /></button>
            <button type="button" className="btn sm plain icon" onClick={onClear} title={t('移除')} aria-label={`${t('移除')} · ${sideLabel(side)}`}><I.IconX /></button>
          </div>
          <div className="dz-file">
            <I.FileGlyph type={doc.type} size={52} />
            <div className="dz-name"><div className="name" title={doc.file.name}>{doc.file.name}</div><div className="sub">{docStat(doc)} · {t('{n} 段', { n: paras })}</div></div>
          </div>
        </> : <>
          {/* 2.0.5：横排——左边插图，右边标题和两个小按钮；支持的格式写在卡片标题行 */}
          <div className="dz-empty">
          {side ? <I.IlloDropB size={64} /> : fest ? <IlloFest id={fest.id} size={64} play={play} /> : <I.IlloDropA size={64} />}
          <div className="dz-tx">
          <div className="title">{t('拖入{s}', { s: sideLabel(side) })}</div>
          <div className="acts"><button className="btn sm blue" onClick={onOpen} title={`${t('选择文件')} · ${kbd(side ? 'mod+shift+O' : 'mod+O')}`}><I.IconUpload />{t('选择文件')}</button><button className="btn sm" onClick={onPaste}><I.IconPaste />{t('粘贴文字')}</button></div>
          </div></div>
        </>}
      {notes}
    </div>
  );
  if (compact) return (
    <div className={`drop compact ${d.over ? 'over' : ''} ${doc ? 'filled' : ''}`} {...d.props}>
      <div className="dz-txt">
        <div className="label">{sideLabel(side)}</div>
        {loading ? <div className="title muted">{t('正在读取…')}</div>
          : doc ? <div className="title file"><TypeTag type={doc.type} /><MidName name={doc.file.name} /></div>
          : <div className="title">{side ? t('拖入对方发来的文件') : t('拖入 Word、PDF 或 TXT')}</div>}
        {doc && !loading && <div className="sub">{docStat(doc)} · {t('{n} 段', { n: doc.blocks.filter((b) => b.kind === 'tr' || b.runs.length).length })}</div>}
      </div>
      {loading ? <div className="spinner sm" /> : doc ? (
        <div className="acts"><button className="btn sm" onClick={onOpen}><I.IconUpload />{t('更换')}</button><button className="btn sm" onClick={onClear}>{t('移除')}</button></div>
      ) : (
        <div className="acts"><button className="btn sm blue" onClick={onOpen} title={`${t('选择文件')} · ${kbd(side ? 'mod+shift+O' : 'mod+O')}`}><I.IconUpload />{t('选择文件')}</button><button className="btn sm" onClick={onPaste}><I.IconPaste />{t('粘贴')}</button></div>
      )}
      {doc?.type === 'pdf' && doc.blocks.length === 0 && <Notice tone="warn" className="stack dz-note" title={t('没读到文字，可能是扫描件。')}>{t('比较后用「OCR 文本」或「图像」模式。')}</Notice>}
      {error && <Notice tone="err" className="stack dz-note" title={error} />}
    </div>
  );
  return (
    <div className={`drop ${d.over ? 'over' : ''} ${doc ? 'filled' : ''}`} {...d.props}>
      <div className="label">{sideLabel(side)}</div>
      {loading ? (<><div className="spinner" /><div className="hint">{t('正在读取…')}</div></>) : doc ? (
        <>
          <I.FileGlyph type={doc.type} size={64} />
          <div className="name">{doc.file.name}</div>
          <div className="sub">{docStat(doc)} · {t('{n} 段', { n: doc.blocks.filter((b) => b.kind === 'tr' || b.runs.length).length })}</div>
          {doc.type === 'pdf' && doc.blocks.length === 0 && <Notice tone="warn" className="stack" title={t('没读到文字，可能是扫描件。')}>{t('比较后用「OCR 文本」或「图像」模式。')}</Notice>}
          <div className="acts"><button className="btn sm" onClick={onOpen}><I.IconUpload />{t('更换')}</button><button className="btn sm plain" onClick={onClear}>{t('移除')}</button></div>
        </>
      ) : (
        <>
          {/* 1.9.1：不带类型的通用文档图标（以前的半透明 TXT 图标像“已经放了一个 TXT”） */}
          <I.DocGeneric size={56} />
          <div className="title">{t('拖入{s}', { s: sideLabel(side) })}</div>
          <div className="hint">{t('支持 Word（.docx）、PDF、TXT')}</div>
          <div className="acts">
            <button className="btn blue" onClick={onOpen} title={`${t('选择文件')} · ${kbd(side ? 'mod+shift+O' : 'mod+O')}`}><I.IconUpload />{t('选择文件')}</button>
            <button className="btn" onClick={onPaste}><I.IconPaste />{t('粘贴文字')}</button>
          </div>
        </>
      )}
      {error && <Notice tone="err" className="stack" title={error} />}
    </div>
  );
}


/** 文件片（规范 3.0）：工具栏左侧，高 36。点一下弹出小菜单（1.9.1：换一个文件… / 存为往来稿）；也可以直接把文件拖上来替换 */
export function FilePill({ side, doc, onOpen, onFiles, changed, onSave, className = '' }: { side: Side; doc: DocModel; onOpen: () => void; onFiles: (f: FileInfo[]) => void; changed: boolean; onSave?: () => void; className?: string }) {
  const d = useDrop(onFiles);
  const ref = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  return (
    <>
      <button ref={ref} type="button" className={`filechip ${d.over ? 'over' : ''}${menu ? ' open' : ''} ${className}`} {...d.props} onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu}
        title={`${doc.file.path || doc.file.name}\n${t('点一下换文件或存为往来稿，也可以直接把文件拖进来')}`} aria-label={`${sideLabel(side)}：${doc.file.name}`}>
        <span className={`badge ${doc.type}`}>{doc.type.toUpperCase()}</span>
        <span className="name">{(() => { const [h, tl] = splitName(doc.file.name); return <><span className="fn-h">{h}</span><span className="fn-t">{tl}</span></>; })()}</span>
        {changed && <span className="chg-dot" title={t('已更新')} />}
      </button>
      <Popover anchor={ref} open={menu} onClose={() => setMenu(false)} width={260} align="start" className="pop-menu filechip-menu" label={doc.file.name}>
        <MenuItem icon={<I.IconUpload />} onClick={() => { setMenu(false); onOpen(); }}>{t('换一个文件…')}</MenuItem>
        {onSave && <MenuItem icon={<I.IconPlusDoc />} onClick={() => { setMenu(false); onSave(); }}>{t('存为往来稿')}</MenuItem>}
      </Popover>
    </>
  );
}


// ---------- 侧栏模式项 ----------
export function ModeItem({ i, on, count, onClick, title }: { i: number; on: boolean; count?: [React.ReactNode, string]; onClick?: () => void; title?: string }) {
  const m = MODES[i];
  return (
    <button type="button" className={`nav-item ${on ? 'on' : ''}`} onClick={onClick} title={title} aria-current={on ? 'page' : undefined}>
      <span className={`mi mc-${m.c}`} aria-hidden="true">{m.g}</span><span className="lbl">{t(m.label)}</span>{count !== undefined && <span className="count" title={count[1]}>{count[0]}</span>}
    </button>
  );
}

// ---------- 审阅栏 ----------
export const VERDICT_FB: Record<Verdict, string> = { a: '已接受，保留新版本', r: '已拒绝，恢复原文', h: '已标为待议，留给律师或领导判断' };
export const VERDICT_SHORT: Record<Verdict, string> = { a: '已接受', r: '已拒绝', h: '待议' };
const quote = (c: Change) => (c.kind === 'ins' ? `${t('新增')} ${short(c.after, 80)}` : c.kind === 'del' ? `${t('删除')} ${short(c.before, 80)}` : c.kind === 'mod' ? `${short(c.before, 40)} → ${short(c.after, 40)}` : short(c.before, 80));
const diffLine = (c: Change) => (c.desc?.k === 'rewrite' ? <><em>{noteText(c)}</em> <del>{short(c.before, 50)}</del><span className="arrow">→</span><ins>{short(c.after, 50)}</ins></>
  : c.kind === 'mod' ? <><del>{short(c.before, 60)}</del><span className="arrow">→</span><ins>{short(c.after, 60)}</ins></>
  : c.kind === 'ins' ? <ins>{short(c.after, 120)}</ins> : c.kind === 'del' ? <del>{short(c.before, 120)}</del>
  : c.kind === 'fmt' ? <>{short(c.before, 60)}<em>（{noteText(c)}）</em></> : <>{short(c.before, 100)}<em>（{t('整段移动')}）</em></>);

export interface ReviewBarProps {
  collapsed: boolean;
  cur?: Change | null; idx: number; total: number;
  /** 「需要留意」标（在位置后、决定前） */
  risk?: React.ReactNode;
  /** 条款名 / 页眉页脚等位置（不含「第 i / n 处」） */
  where: React.ReactNode;
  dec?: Dec; feedback?: Verdict | null;
  /** 「需要留意」标、未保存、身份提示等，跟在位置后面 */
  whereExtra?: React.ReactNode;
  /** 往来稿「上轮」提示 */
  hint?: React.ReactNode;
  note: string; onNote?: (v: string) => void; noteRef?: React.Ref<HTMLInputElement>;
  reviewer: string; initials: string; onReviewer?: () => void;
  onDecide?: (v: Verdict) => void; onToggle?: (collapsed: boolean) => void;
  /** 批注提示等，放在审阅栏最下面 */
  tail?: React.ReactNode;
}
export function ReviewBar(p: ReviewBarProps) {
  const { cur, dec, feedback } = p;
  const cls = feedback ? 'fb-' + feedback : dec?.v ? 'is-' + dec.v : '';
  const nb = <span className={`nb k-${cur?.kind || 'mod'} ${dec?.v ? 'v-' + dec.v : ''}`} aria-hidden="true">{dec?.v === 'a' ? '✓' : dec?.v === 'r' ? '✕' : dec?.v === 'h' ? '?' : p.idx + 1 || '·'}</span>;
  const pos = t('第 {i} / {n} 处', { i: p.idx + 1, n: p.total });
  if (p.collapsed) return (
    <div className={`review-bar collapsed ${cls}`} role="button" tabIndex={0} aria-label={t('展开审阅栏')}
      onClick={() => p.onToggle?.(false)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.onToggle?.(false); } }}>
      {nb}
      <span className="rb-where">{feedback ? t(VERDICT_FB[feedback]) : cur ? <>{p.where}{' · '}{pos}</> : t('点文中任意一处修订开始审阅')}</span>
      <span className="rb-quote">{cur ? quote(cur) : ''}</span>
      <button type="button" className="icon-btn sm rb-toggle" title={`${t('展开')} · ↑ ↓`} aria-label={t('展开审阅栏')} onClick={(e) => { e.stopPropagation(); p.onToggle?.(false); }}><I.IconExpand /></button>
    </div>
  );
  return (
    <div className={`review-bar ${cls}`}>
      {nb}
      <div className="rb-info">
        {feedback ? <span className="fb" role="status">{t(VERDICT_FB[feedback])}</span>
          : cur ? (
            <span className="rb-where">
              {p.where}{' · '}{KIND_LABEL[cur.kind]}{' · '}{pos}
              {p.risk}
              {dec?.v && <span className="rb-dec">{t(VERDICT_SHORT[dec.v])}{dec.by ? ` · ${dec.by}` : ''}</span>}
              {p.whereExtra}
            </span>
          ) : <span className="rb-where">{t('点文中任意一处修订开始审阅')}</span>}
        {cur && <div className="rb-diff">{diffLine(cur)}</div>}
        {p.hint}
        <label className="rb-note">
          <input id={p.onNote ? 'note-input' : undefined} ref={p.noteRef} disabled={!cur || !p.onNote} value={p.note} placeholder={t('备注（可选），会写进 Word 批注')} readOnly={!p.onNote}
            onChange={(e) => p.onNote?.(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') (e.target as HTMLInputElement).blur(); }} aria-label={t('备注')} />
          <Kbd>N</Kbd>
        </label>
      </div>
      <div className="rb-acts">
        <button className="chip as-btn" onClick={p.onReviewer} title={t('审阅人：{n}（点击修改）', { n: p.reviewer })}><span className="av">{p.initials.slice(0, 2)}</span>{p.reviewer}</button>
        <button className="btn red" disabled={!cur} onClick={() => p.onDecide?.('r')} title={`${t('拒绝')} · R`}>{t('拒绝')}<Kbd>R</Kbd></button>
        <button className="btn hold" disabled={!cur} onClick={() => p.onDecide?.('h')} title={`${isEn() ? 'Keep open' : t('待议')} · H`}>{isEn() ? 'Keep open' : t('待议')}<Kbd>H</Kbd></button>
        <button className="btn primary" disabled={!cur} onClick={() => p.onDecide?.('a')} title={`${t('接受')} · A`}>{t('接受')}<Kbd>A</Kbd></button>
        <button type="button" className="icon-btn rb-toggle" title={`${t('收起')} · Esc`} aria-label={t('收起审阅栏')} onClick={() => p.onToggle?.(true)}><I.IconCollapse /></button>
      </div>
      {p.tail}
    </div>
  );
}

// ---------- 撤销提示（外观；倒计时、暂停由调用方管） ----------
export function UndoToastView({ msg, obj, onUndo, onClose, ...rest }: { msg: React.ReactNode; obj?: string; onUndo?: () => void; onClose?: () => void } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="toast undo" role="status" aria-live="polite" {...rest}>
      <span className="tm">{msg}</span>
      {obj && <span className="to" title={obj}>「<MidName name={obj} title={false} />」</span>}
      <button type="button" className="toast-btn" onClick={onUndo}>{t('撤销')} <Kbd>U</Kbd></button>
      <button type="button" className="toast-x" aria-label={t('关闭')} onClick={onClose}><I.IconX /></button>
    </div>
  );
}

// ---------- 审完统计 ----------
export function DoneStats({ n }: { n: Record<Verdict, number> }) {
  return (
    <div className="done-stats">
      {(['a', 'r', 'h'] as Verdict[]).map((v) => <div key={v} className={`done-stat ${v}`}><div className="h">{t(v === 'a' ? '接受' : v === 'r' ? '拒绝' : '待议')}</div><div className="v">{n[v]}</div></div>)}
    </div>
  );
}

/** 说明动画 / 新手教程用的示例文档（只够界面显示：类型、文件名、大小、段数） */
export function demoDoc(name: string, type: 'docx' | 'pdf' | 'txt' = 'docx', size = 24_576, paras = 18): DocModel {
  return { type, file: { path: '', name, ext: type, size, mtime: 0, birthtime: 0, data: new Uint8Array() }, blocks: Array.from({ length: paras }, () => ({ kind: 'p', runs: [{ t: '·' }] })), meta: {} } as unknown as DocModel;
}
