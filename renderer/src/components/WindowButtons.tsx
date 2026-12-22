// 2.0.7（R13）：Windows 10 的窗口按钮。系统按钮覆盖层在 Win10 上改不了底色（会露灰条），所以自己画；
// 尺寸、图标、悬停都照 Windows 11 的样子。Win11 / Linux 由系统画，macOS 用红绿灯，都不渲染这个组件。
import React, { useEffect, useState } from 'react';
import { t } from '../lib/i18n';
import { chrome } from '../lib/platform';

const api = (window as any).api || {};
const G = ({ d }: { d: string }) => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1" shapeRendering="crispEdges" aria-hidden><path d={d} /></svg>;

export function WindowButtons() {
  const [st, setSt] = useState({ max: false, focus: true });
  useEffect(() => {
    if (chrome !== 'custom') return;
    api.winState?.().then((s: any) => s && setSt(s));
    return api.onWinState?.(setSt);
  }, []);
  if (chrome !== 'custom') return null;
  const btn = (cmd: string, label: string, icon: React.ReactNode, cls = '') => (
    // 和系统一致：Tab 不停在上面；按下时不抢输入框的焦点
    <button type="button" tabIndex={-1} className={`wb ${cls}`} aria-label={label} title={label} onMouseDown={(e) => e.preventDefault()} onClick={() => api.winCmd?.(cmd)}>{icon}</button>
  );
  return (
    <div onMouseEnter={() => setSt((s) => ({ ...s }))} /* 切过语言后，移上来时名字也跟着换 */ className={`win-btns${st.focus ? '' : ' blur'}`}>
      {btn('min', t('最小化'), <G d="M0 5.5h10" />)}
      {btn('max', st.max ? t('还原') : t('最大化'), st.max ? <G d="M.5 2.5h7v7h-7zM2.5 2.5v-2h7v7h-2" /> : <G d="M.5.5h9v9h-9z" />)}
      {btn('close', t('关闭'), <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden><path d="M0 0l10 10M10 0L0 10" /></svg>, 'close')}
    </div>
  );
}
