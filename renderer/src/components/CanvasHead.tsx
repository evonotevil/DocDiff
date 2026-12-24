import React from 'react';
import { t } from '../lib/i18n';
import { MidName, TypeTag } from './ui';

/**
 * 画布标题行里的一侧（2.0.8 · R15 / R18）。
 * 单次比较：工具栏已经写了类型和文件名，这里只写这一侧是什么；
 * 往来稿：工具栏只有版本号，这里写「V3 + 类型 + 文件名」，和上面对得上。
 * ver 传 "3|ours" 这样的字符串，不传对象，免得带动富文本整页重画。
 */
export function SideHead({ side, type, name, ver, bar }: { side: 0 | 1; type: string; name: string; ver?: string; /** 合并视图：前面加一条和正文左侧色条同色的短条 */ bar?: boolean }) {
  const role = t(side ? '修改后文档' : '原始文档');
  const mark = bar ? <i className={side ? 'ins' : 'del'} aria-hidden="true" /> : null;
  if (!ver) return <span className="side-head" title={name}>{mark}<span className="role">{role}</span></span>;
  const [n, who] = ver.split('|');
  return <span className="side-head"><span className="sr-only">{role}</span>{mark}<span className={`vn ${who}`}>V{n}</span><TypeTag type={type} /><MidName name={name} className="nm" /></span>;
}
