// 在 Figma 插件环境里运行（Claude 用 Figma 连接器的 use_figma，或 Figma 桌面版的开发者控制台）。
// 返回一段 JSON，原样保存为 docs/figma-variables.json，再跑 npm run tokens:figma。
const cols = await figma.variables.getLocalVariableCollectionsAsync(); const vars = await figma.variables.getLocalVariablesAsync();
const hx = (c) => '#' + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('') + ((c.a ?? 1) < 0.999 ? Math.round(c.a * 255).toString(16).padStart(2, '0') : '');
const resolve = async (val, modeName) => { let g = 0; while (val && val.type === 'VARIABLE_ALIAS' && g++ < 6) { const t = await figma.variables.getVariableByIdAsync(val.id); const c = cols.find((c) => c.id === t.variableCollectionId); const m = (c.modes.find((m) => m.name === modeName) || c.modes[0]).modeId; val = t.valuesByMode[m]; } return val; };
const out = [];
for (const v of vars) {
  const c = cols.find((c) => c.id === v.variableCollectionId); const e = { collection: c.name, name: v.name.split('/').pop(), path: v.name };
  if (v.resolvedType === 'COLOR') { e.light = hx(await resolve(v.valuesByMode[c.modes.find((m) => m.name === 'Light').modeId], 'Light')); e.dark = hx(await resolve(v.valuesByMode[c.modes.find((m) => m.name === 'Dark').modeId], 'Dark')); }
  else e.value = v.valuesByMode[c.modes[0].modeId];
  out.push(e);
}
out.sort((a, b) => (a.collection + a.path).localeCompare(b.collection + b.path));
return JSON.stringify({ source: 'Figma', exported: new Date().toISOString().slice(0, 10), variables: out });
