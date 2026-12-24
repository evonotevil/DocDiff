import React, { useMemo, useRef, useState } from 'react';
import { t, isEn, fmtShortDate } from '../lib/i18n';
import * as I from './icons';
import { Popover, MenuItem } from './Popover';
import { Modal } from './Modal';
import { Notice } from './Panel';
import type { DocModel, FileInfo } from '../lib/model';
import { useDrop } from '../lib/drop';
import { MidName, TypeTag, Info } from './ui';
import { pairName } from '../lib/pairName';
import { type Template, type TplVersion, type Library as Lib, pick, live, fingerprint } from '../lib/library';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const md = (ms: number) => { const d = new Date(ms); return isEn() ? fmtShortDate(ms) : t('{m}月{d}日', { m: d.getMonth() + 1, d: d.getDate() }); };

/** 首页「模板」栏（1.8） */
/** 1.9.3（F9b / F11）：空卡片——72px 插画 + 一句标题 + 一句说明；往来稿、模板的空卡片多一个“看看怎么用” */
/** 2.0.4：卡片底栏右边的「看看怎么用（30 秒）」，往来稿和模板同一写法 */
export function HowTo({ onClick, label }: { onClick: () => void; label: string }) {
  return <button type="button" className="link-btn how-link" onClick={onClick} title={label}><I.IconPlay />{t('看看怎么用（30 秒）')}</button>;
}

export function EmptyCard({ illo, title, desc, demo, demoLabel, row }: { illo: React.ReactNode; title: string; desc: string; demo?: () => void; demoLabel?: string; /** 2.0.4 首页：横排的小空状态 */ row?: boolean }) {
  return (
    <div className={`empty-card${row ? ' row' : ''}`}>
      {illo}
      {row ? <div className="ec-tx"><p className="ec-t">{title}</p><p className="ec-d">{desc}</p>{demo && <button type="button" className="link-btn ec-demo" onClick={demo}><I.IconPlay />{demoLabel || t('看看怎么用（30 秒）')}</button>}</div>
        : <><p className="ec-t">{title}</p><p className="ec-d">{desc}</p>{demo && <button type="button" className="link-btn ec-demo" onClick={demo}><I.IconPlay />{demoLabel || t('看看怎么用（30 秒）')}</button>}</>}
    </div>
  );
}

/** 2.0.5：首页记录卡「模板」页签里的列表（不带卡片外框，搜索词由外面传入） */
export function TemplatesList({ lib, threadCount, onUse, onAddVersion, onRename, onDelete, onDeleteVersion, query = '' }: {
  lib: Lib; threadCount: (tid: string) => number; query?: string;
  onUse: (tpl: Template) => void; onAddVersion: (tpl: Template) => void;
  onRename: (tpl: Template, name: string) => void; onDelete: (tpl: Template) => void; onDeleteVersion: (tpl: Template, v: TplVersion) => void;
}) {
  const all = live(lib.templates);
  const q = query.trim().toLowerCase();
  const tpls = q ? all.filter((x) => x.name.toLowerCase().includes(q) || x.versions.some((v) => v.label.toLowerCase().includes(q))) : all;
  if (all.length === 0) return <EmptyCard row illo={<I.IlloTpl size={52} />} title={t('把标准合同存成模板')} desc={t('对方改稿来了，只放对方的文件就能比。')} />;
  if (tpls.length === 0) return <NoMatch q={query} />;
  return <div className="lib-rows">{tpls.map((tp) => <TemplateRow key={tp.id} tpl={tp} n={threadCount(tp.id)} onUse={onUse} onAddVersion={onAddVersion} onRename={onRename} onDelete={onDelete} onDeleteVersion={onDeleteVersion} />)}</div>;
}

/** 2.0.7（R12）：两边同名时名字只写一次；只有扩展名不同就写类型 */
function sameStem(a: { name: string; ext: string }, b: { name: string; ext: string }) {
  const stem = (s: string) => s.replace(/\.[^.]+$/, '');
  if (stem(a.name) !== stem(b.name)) return null;
  return a.ext !== b.ext ? { common: stem(a.name), a: a.ext.toUpperCase(), b: b.ext.toUpperCase() } : { common: stem(a.name), a: t('原始'), b: t('修改后') };
}

/** 2.0.5：搜索没有结果 */
export function NoMatch({ q }: { q: string }) {
  return <p className="lib-nomatch" role="status">{t('没有找到「{q}」', { q: q.trim() })}</p>;
}

/** 2.0.5：记录行右侧的审阅状态——进度条 + 已决定 / 全部；审完打勾；没开始写「未开始」 */
export function RowStatus({ prog, saving, opening, text }: { prog?: { total: number; decided: number } | null; saving?: boolean; /** 2.0.9：文件大，读得久 */ opening?: boolean; text?: string }) {
  const has = !!(prog && prog.total);
  const done = has && prog!.decided >= prog!.total;
  const part = has && !done && prog!.decided > 0;   // 2.0.8：一处都没决定就写「未开始」，和最近比较一致
  return (
    <span className={`rc-st rr-st${saving || opening ? ' busy' : done ? ' done' : part ? ' part' : ''}`} role={saving || opening ? 'status' : undefined}>
      {saving ? <><span className="spin-dot" aria-hidden="true" />{t('正在存为往来稿…')}</>
        : opening ? <><span className="spin-dot" aria-hidden="true" />{t('正在打开…')}</>
        : text !== undefined ? text
        : done ? <><I.IconOk />{t('已审完')}</>
        : part ? <><span className="rr-bar" aria-hidden="true"><i style={{ width: `${Math.round((prog!.decided / prog!.total) * 100)}%` }} /></span>{t('{d} / {n}', { d: prog!.decided, n: prog!.total })}</>
        : t('未开始')}
    </span>
  );
}

function TemplateRow({ tpl, n, onUse, onAddVersion, onRename, onDelete, onDeleteVersion }: {
  tpl: Template; n: number; onUse: (t: Template) => void; onAddVersion: (t: Template) => void;
  onRename: (t: Template, name: string) => void; onDelete: (t: Template) => void; onDeleteVersion: (t: Template, v: TplVersion) => void;
}) {
  const more = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const latest = tpl.versions[tpl.versions.length - 1];
  return (
    // 1.8.1：行本身不是按钮（里面还有“…”），“打开”由铺满整行的透明按钮承担，避免嵌套交互
    // 2.0.5：和最近比较、往来稿同一套列——类型 · 名称 · 版本 · 时间 · 状态 · 更多
    <div className="lib-row rec-row">
      {edit === null && <button type="button" className="row-open" title={tpl.name} aria-label={t('用模板「{n}」比较', { n: tpl.name })} onClick={() => onUse(tpl)} />}
      <TypeTag type={latest?.file.ext || 'docx'} />
      {edit !== null
        ? <input className="tin s lib-edit rc-name" autoFocus value={edit} onClick={(e) => e.stopPropagation()} onChange={(e) => setEdit(e.target.value)}
            onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' && edit.trim()) { onRename(tpl, edit.trim()); setEdit(null); } if (e.key === 'Escape') setEdit(null); }}
            onBlur={() => { if (edit.trim() && edit.trim() !== tpl.name) onRename(tpl, edit.trim()); setEdit(null); }} aria-label={t('模板名称')} />
        : <span className="rc-name nm" title={tpl.name}>{tpl.name}</span>}
      <span className="rc-ver">{t('{n} 个版本', { n: tpl.versions.length })}{latest ? ' · ' + t('最新 {v}', { v: latest.label }) : ''}</span>
      <span className="rc-time">{latest ? md(latest.added) : ''}</span>
      <RowStatus text={n ? t('{n} 份往来稿', { n }) : ''} />
      <button ref={more} type="button" className="btn sm plain icon" aria-label={t('更多')} title={t('更多')} onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}><I.IconMore /></button>
      <Popover anchor={more} open={menu} onClose={() => setMenu(false)} width={300} title={tpl.name}>
        <div onClick={(e) => e.stopPropagation()}>
          <MenuItem icon={<I.IconSwap />} onClick={() => { setMenu(false); onUse(tpl); }}>{t('用它比较…')}</MenuItem>
          <MenuItem icon={<I.IconUpload />} onClick={() => { setMenu(false); onAddVersion(tpl); }}>{t('上传新版本…')}</MenuItem>
          <MenuItem icon={<I.IconEdit />} onClick={() => { setMenu(false); setEdit(tpl.name); }}>{t('重命名')}</MenuItem>
          {tpl.versions.length > 1 && <div className="lib-vers">
            <div className="grp">{t('版本')}</div>
            {[...tpl.versions].reverse().map((v) => (
              <div key={v.id} className="lib-ver"><span className="l">{v.label}</span><span className="d">{md(v.added)}</span>
                <button type="button" className="btn sm plain icon" title={t('删除这个版本')} aria-label={t('删除这个版本')} onClick={() => { setMenu(false); onDeleteVersion(tpl, v); }}><I.IconX /></button>
              </div>
            ))}
          </div>}
          <MenuItem icon={<I.IconX />} tone="danger" onClick={() => { setMenu(false); onDelete(tpl); }}>{t('删除模板')}</MenuItem>
        </div>
      </Popover>
    </div>
  );
}

/** 用模板比较：放入对方文件 → 自动选出对方是在哪一版上改的 → 开始比较 */
export function TemplateCompareDialog({ tpl, B, bBusy, onPickB, onDropB, onStart, onClose }: {
  tpl: Template; B: DocModel | null; bBusy: boolean;
  onPickB: () => void; onDropB: (f: FileInfo[]) => void; onStart: (v: TplVersion) => void; onClose: () => void;
}) {
  const drop = useDrop(onDropB);
  const res = useMemo(() => (B ? pick(fingerprint(B), tpl.versions) : null), [B, tpl]);
  const [sel, setSel] = useState<string | null>(null);
  const chosen = sel ?? (res?.best && !res.tie ? res.best.item.id : tpl.versions.length === 1 ? tpl.versions[0].id : null);
  const score = (v: TplVersion) => res?.ranked.find((r) => r.item.id === v.id)?.score;
  const ordered = res ? res.ranked.map((r) => r.item) : [...tpl.versions].reverse();
  const best = res?.best;
  const others = res?.ranked.filter((r) => r.item.id !== best?.item.id) || [];
  return (
    <Modal title={t('用模板比较')} onClose={onClose} className="tpl-dlg spec"
      footer={<><button type="button" className="btn big" onClick={onClose}>{t('取消')}</button>
        <button type="button" className="btn big primary" disabled={!B || !chosen} onClick={() => onStart(tpl.versions.find((v) => v.id === chosen)!)}>{t('开始比较')}</button></>}>
      <div className="pair">
        <div className="pair-row"><span className="role">{t('原始文档')}</span><TypeTag type={tpl.versions[0]?.file.ext || 'docx'} /><span className="nm">{tpl.name}</span>
          <span className="tag">{chosen ? tpl.versions.find((v) => v.id === chosen)?.label : t('待选版本')}</span></div>
        <button type="button" className={`pair-row pick ${drop.over ? 'over' : ''}`} onClick={onPickB} disabled={bBusy} {...drop.props}>
          <span className="role">{t('修改后文档')}</span>
          {B ? <><TypeTag type={B.type} /><span className="nm">{B.file.name}</span><span className="tag">{t('对方')}</span></>
            : <span className="nm hint">{bBusy ? t('正在读取…') : t('拖入对方发来的文件，或点击选择')}</span>}
        </button>
      </div>
      {B && res && tpl.versions.length > 1 && (
        best
          ? (res.tie
            ? <Notice tone="warn" title={t('有两个版本都很像，选一个来比')}>{t('相同段落 {a} 和 {b}，差得太少，不替你选。', { a: pct(best.score), b: pct(others[0].score) })}</Notice>
            : <Notice tone="info" title={t('自动选了 {v}', { v: best.item.label })}>{t('对方文件和它相同的段落最多（{a}）{rest}。模板发出后你可能又改过，用对方实际拿到的那一版来比，才不会把你自己的修改算成对方的。', { a: pct(best.score), rest: others.length ? t('，{v} 只有 {b}', { v: others[0].item.label, b: pct(others[0].score) }) : '' })}</Notice>)
          : <Notice tone="warn" title={t('看不出对方是在哪一版上改的')}>{t('和每个版本相同的段落都不到一半。可能不是这份模板，也可以手动选一个版本。')}</Notice>
      )}
      {tpl.versions.length > 1 && (
        <div className="choice" role="radiogroup" aria-label={t('模板版本')}>
          <div className="grp">{t('模板版本')}</div>
          {ordered.map((v) => {
            const s = score(v);
            return (
              <button key={v.id} type="button" role="radio" aria-checked={chosen === v.id} className={`menu-item ${chosen === v.id ? 'on' : ''}`} onClick={() => setSel(v.id)}>
                {chosen === v.id ? <I.IconCheck /> : <span className="sp" />}<span className="grow">{v.label}</span>
                {s !== undefined && <span className="meta">{t('相同段落 {p}', { p: pct(s) })}{best && !res!.tie && best.item.id === v.id ? ' · ' + t('推荐') : ''}</span>}
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

/** 首页：只放了对方文件时，认出它像哪个模板（M3 起也认往来稿） */
export function MatchNotice({ title, body, action, onUse, onDismiss }: { title: string; body: string; action: string; onUse: () => void; onDismiss: () => void }) {
  return (
    <Notice tone="info" className="lib-match" title={title}
      action={<button type="button" className="btn sm primary" onClick={onUse}>{action}</button>} onClose={onDismiss} closeLabel={t('不用')}>
      {body}
    </Notice>
  );
}

/**
 * 「最近比较」的一行（1.8 · R1）：共同的名字只写一次，第二行写两边不同的那一段 · 时间；状态在右侧固定一列。
 * 属于往来稿的一对写往来稿名和“V1 → V3”；两份文件名没有共同部分时退回“A → B”。完整文件名在悬停里。
 */
export function RecentRow({ a, b, time, prog, thread, onOpen, onSave, onRemove, saving, opening, pasted = 0 }: {
  opening?: boolean;
  /** 1.9.1：正在后台存为往来稿 */
  saving?: boolean;
  a: { name: string; ext: string }; b: { name: string; ext: string }; time: string;
  prog: { total: number; decided: number } | null;
  thread?: { name: string; a: string; b: string } | null;
  onOpen: () => void; onSave?: () => void; onRemove: () => void;
  /** 2.0.3 R2：几边是粘贴的文字（粘贴的不能存为往来稿） */
  pasted?: 0 | 1 | 2;
}) {
  const more = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const pn = thread ? { common: thread.name, a: thread.a, b: thread.b } : pasted === 2 ? { common: t('粘贴的文字'), a: t('原始'), b: t('修改后') } : pairName(a.name, b.name) || sameStem(a, b);
  // 2.0.8：版本列没有内容时不占位，名字一直写到时间那一列
  const noVer = !pn && pasted !== 1;
  return (
    <div className={`lib-row rec-row recent-row${noVer ? ' no-ver' : ''}${saving ? ' saving' : ''}`} aria-busy={saving || undefined}>
      <button type="button" className="row-open" disabled={saving} title={`${a.name}\n→ ${b.name}`} aria-label={t('打开比较：{a} → {b}', { a: a.name, b: b.name })} onClick={onOpen} />
      <TypeTag type={b.ext} />
      {pn ? <span className="rc-name rr-name"><MidName name={pn.common} title={false} /></span>
        : <span className="rc-name rr-name pair"><MidName name={a.name} title={false} /><span className="rr-arr" aria-label={t('到')}>→</span><MidName name={b.name} title={false} /></span>}
      {!noVer && <span className="rc-ver rr-diff">{pn && <><b>{pn.a}</b><span className="rr-arr" aria-label={t('到')}>→</span><b>{pn.b}</b></>}{pasted === 1 && <span className="rr-paste">{pn ? ' · ' : ''}{t('一边是粘贴的文字')}</span>}</span>}
      <span className="rc-time rr-time">{time}</span>
      <RowStatus prog={prog} saving={saving} opening={opening} />
      <button ref={more} type="button" className="btn sm plain icon" aria-label={t('更多')} title={t('更多')} disabled={saving} onClick={(e) => { e.stopPropagation(); setMenu(!menu); }}><I.IconMore /></button>
      <Popover anchor={more} open={menu} onClose={() => setMenu(false)} width={260} className="pop-menu" label={t('更多')}>
        {onSave && <MenuItem icon={<I.IconPlusDoc />} onClick={() => { setMenu(false); onSave(); }}>{t('存为往来稿')}</MenuItem>}
        <MenuItem icon={<I.IconX />} onClick={() => { setMenu(false); onRemove(); }}>{t('从列表移除')}</MenuItem>
      </Popover>
    </div>
  );
}
