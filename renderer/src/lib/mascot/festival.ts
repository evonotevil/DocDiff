// 2.0.9 节日布置（R16）：七个主要节日，节前 3 天到节后 1 天。首页插图换一枚章，对对的气泡写「一处修订」。
// 日期在本机算、不联网。文案中英文各写各的（不是翻译），所以不进词典。
import { isEn } from '../i18n';
import { movable } from './holidays';

export type FestId = 'newYear' | 'springFestival' | 'lantern' | 'dragonBoat' | 'midAutumn' | 'halloween' | 'christmas';
/** day：-3 / -2 / -1 = 节前几天，0 = 当天，1 = 节后一天；year：节日当天所在的年份 */
export interface Fest { id: FestId; day: number; year: number }
export const FEST_IDS: FestId[] = ['newYear', 'springFestival', 'lantern', 'dragonBoat', 'midAutumn', 'halloween', 'christmas'];
export const FEST_BEFORE = 3, FEST_AFTER = 1;

/** 差异标记：d 删除、i 新增、f 格式、m 移动；不写 = 没改的字 */
export type Mark = [kind: '' | 'd' | 'i' | 'f' | 'm', text: string];

const dayNo = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86400000);
const fromKey = (s?: string) => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return dayNo(y, m, d); };
function dateOf(id: FestId, y: number): number | null {
  if (id === 'newYear') return dayNo(y, 1, 1);
  if (id === 'halloween') return dayNo(y, 10, 31);
  if (id === 'christmas') return dayNo(y, 12, 25);
  return fromKey(movable(y)[id]);
}
/** 今天在哪个节日的 5 天里（七个节日的时间段互不重叠） */
export function festOn(now = new Date()): Fest | null {
  const today = dayNo(now.getFullYear(), now.getMonth() + 1, now.getDate());
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) for (const id of FEST_IDS) {
    const at = dateOf(id, y);
    if (at === null) continue;
    const day = today - at;
    if (day >= -FEST_BEFORE && day <= FEST_AFTER) return { id, day, year: y };
  }
  return null;
}

const ZH: Record<FestId, string> = { newYear: '元旦', springFestival: '春节', lantern: '元宵', dragonBoat: '端午', midAutumn: '中秋', halloween: '万圣节', christmas: '圣诞' };
const EN: Record<FestId, string> = { newYear: 'New Year', springFestival: 'Lunar New Year', lantern: 'the Lantern Festival', dragonBoat: 'Dragon Boat Day', midAutumn: 'Mid-Autumn', halloween: 'Halloween', christmas: 'Christmas' };
const ANIMAL = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
const ANIMAL_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

export function festLine({ id, day, year }: Fest, en = isEn()): Mark[] {
  if (day < 0) return en
    ? [['d', String(1 - day)], ['i', String(-day)], ['', `${day === -1 ? ' day' : ' days'} to ${EN[id]}`]]
    : [['', `离${ZH[id]}还有 `], ['d', String(1 - day)], ['i', String(-day)], ['', ' 天']];
  const z = (((year - 4) % 12) + 12) % 12, z0 = (z + 11) % 12;
  if (day === 0) {
    if (en) switch (id) {
      case 'newYear': return [['d', String(year - 1)], ['i', String(year)], ['', '. Happy New Year!']];
      case 'springFestival': return [['', 'Year of the '], ['d', ANIMAL_EN[z0]], ['i', ANIMAL_EN[z]]];
      case 'lantern': return [['', 'Tonight: a '], ['f', 'full'], ['', ' moon and lanterns']];
      case 'dragonBoat': return [['d', 'Rough draft'], ['i', 'Smooth sailing'], ['', ' today']];
      case 'midAutumn': return [['', 'You tonight: office → '], ['m', 'home']];
      case 'halloween': return [['', 'There are '], ['d', 'no'], ['', ' ghosts here']];
      default: return [['', 'Merry '], ['d', 'deadline'], ['i', 'Christmas']];
    }
    switch (id) {
      case 'newYear': return [['d', String(year - 1)], ['i', String(year)], ['', '，新年快乐']];
      case 'springFestival': return [['d', ANIMAL[z0]], ['i', ANIMAL[z]], ['', '年大吉']];
      case 'lantern': return [['', '今晚团'], ['f', '圆'], ['', '，元宵快乐']];
      case 'dragonBoat': return [['', '端午'], ['d', '快乐'], ['i', '安康']];
      case 'midAutumn': return [['', '今晚的你：公司 → '], ['m', '家']];
      case 'halloween': return [['', '这里'], ['d', '没'], ['', '有鬼']];
      default: return [['', '今天'], ['i', '不'], ['', '加班，圣诞快乐']];
    }
  }
  if (en) switch (id) {
    case 'newYear': return [['', `${year}, day `], ['d', '1'], ['i', '2']];
    case 'springFestival': return [['', 'Day '], ['d', '1'], ['i', '2'], ['', ' of the new year']];
    case 'lantern': return [['', 'The holidays are '], ['d', 'on'], ['i', 'over']];
    case 'dragonBoat': return [['', 'Zongzi: '], ['d', 'plenty'], ['i', 'all gone']];
    case 'midAutumn': return [['', 'The moon is '], ['i', 'still'], ['', ' round']];
    case 'halloween': return [['', 'The ghosts have '], ['d', 'arrived'], ['i', 'left']];
    default: return [['', 'Presents: '], ['d', 'wrapped'], ['i', 'unwrapped']];
  }
  switch (id) {
    case 'newYear': return [['', `${year} 年，第 `], ['d', '1'], ['i', '2'], ['', ' 天']];
    case 'springFestival': return [['', '初'], ['d', '一'], ['i', '二'], ['', '，继续过年']];
    case 'lantern': return [['', '年'], ['d', '没'], ['', '过完了']];
    case 'dragonBoat': return [['', '粽子'], ['d', '还有'], ['i', '吃完了']];
    case 'midAutumn': return [['', '十'], ['d', '五'], ['i', '六'], ['', '的月亮也圆']];
    case 'halloween': return [['', '鬼'], ['d', '来了'], ['i', '走了']];
    default: return [['', '礼物'], ['d', '待拆'], ['i', '已拆']];
  }
}
/** 读屏只念改好的那句 */
export const festText = (m: Mark[]) => m.filter(([k]) => k !== 'd').map(([, s]) => s).join('');

const KEY = 'docdiff.fest.played';
/** 章落下、划字的动画每天只放一次：第一次问返回 true */
export function firstToday(f: Fest): boolean {
  const k = `${f.year}.${f.id}.${f.day}`;
  try { if (localStorage.getItem(KEY) === k) return false; localStorage.setItem(KEY, k); return true; } catch { return false; }
}
