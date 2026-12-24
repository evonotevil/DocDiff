// 2.0.9 节日布置：时间段（前 3 天到后 1 天）、互不重叠、2036 年以后的农历现算、文案。node scripts/test-festival.mjs
import * as esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, '.cache', 'festival.mjs');
globalThis.window = globalThis; globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
await esbuild.build({ stdin: { contents: "export * from './renderer/src/lib/mascot/festival'; export { movable, hitsOn } from './renderer/src/lib/mascot/holidays'; export { homeLine } from './renderer/src/lib/mascot/lines';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'error' });
const { festOn, festLine, festText, firstToday, FEST_IDS, movable, homeLine } = await import('file://' + out + '?' + Date.now());
let bad = 0; const ok = (k, v, i) => { if (!v) bad++; console.log(`${v ? 'ok  ' : 'FAIL'} ${k}${!v && i !== undefined ? ' ' + JSON.stringify(i) : ''}`); };
const D = (s, add = 0) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d + add, 10); };
const dates = (y) => ({ newYear: `${y}-01-01`, halloween: `${y}-10-31`, christmas: `${y}-12-25`, ...Object.fromEntries(['springFestival', 'lantern', 'dragonBoat', 'midAutumn'].map((k) => [k, movable(y)[k]])) });
{ const err = []; for (let y = 2026; y <= 2060; y++) for (const [id, s] of Object.entries(dates(y))) { for (let k = -3; k <= 1; k++) { const f = festOn(D(s, k)); if (!f || f.id !== id || f.day !== k || f.year !== y) err.push([id, s, k, f]); } for (const k of [-4, 2]) if (festOn(D(s, k))) err.push([id, s, k, festOn(D(s, k))]); }
  ok('2026–2060 七个节日：前 3 天到后 1 天出现，再早、再晚都没有', !err.length, err.slice(0, 4)); }
ok('圣诞：12/22 开始，12/26 最后一天，12/27 恢复', !festOn(D('2026-12-21')) && festOn(D('2026-12-22')).day === -3 && festOn(D('2026-12-26')).day === 1 && !festOn(D('2026-12-27')));
ok('元旦从上一年 12/29 开始，年份按元旦那年算', festOn(D('2026-12-29')).id === 'newYear' && festOn(D('2026-12-29')).year === 2027);
const WANT = {
  2037: {"springFestival": "2037-02-15", "lantern": "2037-03-01", "dragonBoat": "2037-06-18", "qixi": "2037-08-17", "midAutumn": "2037-09-24"},
  2038: {"springFestival": "2038-02-04", "lantern": "2038-02-18", "dragonBoat": "2038-06-07", "qixi": "2038-08-07", "midAutumn": "2038-09-13"},
  2039: {"springFestival": "2039-01-24", "lantern": "2039-02-07", "dragonBoat": "2039-05-27", "qixi": "2039-08-26", "midAutumn": "2039-10-02"},
  2040: {"springFestival": "2040-02-12", "lantern": "2040-02-26", "dragonBoat": "2040-06-14", "qixi": "2040-08-14", "midAutumn": "2040-09-20"},
  2041: {"springFestival": "2041-02-01", "lantern": "2041-02-15", "dragonBoat": "2041-06-03", "qixi": "2041-08-03", "midAutumn": "2041-09-10"},
  2042: {"springFestival": "2042-01-22", "lantern": "2042-02-05", "dragonBoat": "2042-06-22", "qixi": "2042-08-22", "midAutumn": "2042-09-28"},
  2043: {"springFestival": "2043-02-10", "lantern": "2043-02-24", "dragonBoat": "2043-06-11", "qixi": "2043-08-11", "midAutumn": "2043-09-17"},
  2044: {"springFestival": "2044-01-30", "lantern": "2044-02-13", "dragonBoat": "2044-05-31", "qixi": "2044-07-31", "midAutumn": "2044-10-05"},
  2045: {"springFestival": "2045-02-17", "lantern": "2045-03-03", "dragonBoat": "2045-06-19", "qixi": "2045-08-19", "midAutumn": "2045-09-25"},
  2046: {"springFestival": "2046-02-06", "lantern": "2046-02-20", "dragonBoat": "2046-06-08", "qixi": "2046-08-08", "midAutumn": "2046-09-15"},
  2047: {"springFestival": "2047-01-26", "lantern": "2047-02-09", "dragonBoat": "2047-05-29", "qixi": "2047-08-27", "midAutumn": "2047-10-04"},
  2048: {"springFestival": "2048-02-14", "lantern": "2048-02-28", "dragonBoat": "2048-06-15", "qixi": "2048-08-16", "midAutumn": "2048-09-22"},
  2049: {"springFestival": "2049-02-02", "lantern": "2049-02-16", "dragonBoat": "2049-06-04", "qixi": "2049-08-05", "midAutumn": "2049-09-11"},
  2050: {"springFestival": "2050-01-23", "lantern": "2050-02-06", "dragonBoat": "2050-06-23", "qixi": "2050-08-23", "midAutumn": "2050-09-30"},
  2051: {"springFestival": "2051-02-11", "lantern": "2051-02-25", "dragonBoat": "2051-06-13", "qixi": "2051-08-12", "midAutumn": "2051-09-19"},
  2052: {"springFestival": "2052-02-01", "lantern": "2052-02-15", "dragonBoat": "2052-06-01", "qixi": "2052-08-01", "midAutumn": "2052-09-07"},
  2053: {"springFestival": "2053-02-19", "lantern": "2053-03-05", "dragonBoat": "2053-06-20", "qixi": "2053-08-20", "midAutumn": "2053-09-26"},
  2054: {"springFestival": "2054-02-08", "lantern": "2054-02-22", "dragonBoat": "2054-06-10", "qixi": "2054-08-10", "midAutumn": "2054-09-16"},
  2055: {"springFestival": "2055-01-28", "lantern": "2055-02-11", "dragonBoat": "2055-05-30", "qixi": "2055-08-29", "midAutumn": "2055-10-05"},
  2056: {"springFestival": "2056-02-15", "lantern": "2056-02-29", "dragonBoat": "2056-06-17", "qixi": "2056-08-17", "midAutumn": "2056-09-24"},
  2057: {"springFestival": "2057-02-04", "lantern": "2057-02-18", "dragonBoat": "2057-06-06", "qixi": "2057-08-06", "midAutumn": "2057-09-13"},
  2058: {"springFestival": "2058-01-24", "lantern": "2058-02-07", "dragonBoat": "2058-06-25", "qixi": "2058-08-25", "midAutumn": "2058-10-02"},
  2059: {"springFestival": "2059-02-12", "lantern": "2059-02-26", "dragonBoat": "2059-06-14", "qixi": "2059-08-14", "midAutumn": "2059-09-21"},
  2060: {"springFestival": "2060-02-02", "lantern": "2060-02-16", "dragonBoat": "2060-06-03", "qixi": "2060-08-02", "midAutumn": "2060-09-09"}
};
{ const err = []; for (const y in WANT) for (const k in WANT[y]) if (movable(+y)[k] !== WANT[y][k]) err.push([y, k, movable(+y)[k], WANT[y][k]]); ok('2037–2060 农历节日现算，和独立的农历库一致（含闰月年份）', !err.length, err.slice(0, 5)); }
ok('2037 复活节 4/5、2038 复活节 4/25', movable(2037).easter === '2037-04-05' && movable(2038).easter === '2038-04-25', [movable(2037).easter, movable(2038).easter]);
{ const err = []; for (const id of FEST_IDS) for (let day = -3; day <= 1; day++) for (const en of [false, true]) { const m = festLine({ id, day, year: 2027 }, en), marks = m.filter(([k]) => k); if (!marks.length || marks.length > 2 || (en && /[一-鿿]/.test(m.map((x) => x[1]).join(''))) || m.map((x) => x[1]).join('').length > (en ? 36 : 16)) err.push([id, day, en, m]); } ok('70 句（中英各 35）：每句只改一处，不太长，英文里没有中文', !err.length, err); }
ok('读屏只念改好的那句', festText(festLine({ id: 'dragonBoat', day: 0, year: 2027 }, false)) === '端午安康' && festText(festLine({ id: 'christmas', day: -3, year: 2026 }, false)) === '离圣诞还有 3 天');
ok('年份和生肖按当年算', festText(festLine({ id: 'springFestival', day: 0, year: 2027 }, false)) === '羊年大吉' && festText(festLine({ id: 'springFestival', day: 0, year: 2028 }, false)) === '猴年大吉' && festText(festLine({ id: 'newYear', day: 0, year: 2030 }, false)) === '2030，新年快乐');
{ const f = festOn(D('2026-12-25')); ok('动画每天只放一次', firstToday(f) && !firstToday(f) && firstToday(festOn(D('2026-12-26')))); }
ok('当天撞上别的节日：先说当天那个（12/31 跨年）', !homeLine(D('2026-12-31')).fest && /今年最后/.test(homeLine(D('2026-12-31')).text) && festOn(D('2026-12-31')).id === 'newYear');
ok('关掉开关：不提节日', !homeLine(D('2026-12-25'), false, false, false).fest && !/节日/.test(homeLine(D('2026-12-25'), false, false, false).text));
{ localStorage.m = {}; homeLine(D('2026-12-22')); const a = /christmas/.test(JSON.stringify(localStorage.m)); homeLine(D('2026-12-25')); ok('图鉴按当天解锁，节前不提前记', !a && /hol:christmas/.test(JSON.stringify(localStorage.m)), localStorage.m); }
console.log(bad ? `\n${bad} 项没过` : '\n全部通过'); process.exit(bad ? 1 : 0);
