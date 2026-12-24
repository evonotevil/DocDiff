// 2.0.8 R20：两份文件共同名字的写法。用法：node scripts/test-pairname.mjs
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({ entryPoints: [join(root, 'renderer/src/lib/pairName.ts')], bundle: true, format: 'esm', write: false });
const { pairName } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].contents).toString('base64'));
const cases = [
  ['保密协议（我方稿）.docx', '保密协议（对方修订）.docx', '保密协议|我方稿|对方修订'],
  ['合同(1).docx', '合同(2).docx', '合同|1|2'],
  ['合同【初稿】.docx', '合同【终稿】.docx', '合同|初稿|终稿'],
  ['协议（V1）-张三.docx', '协议（V2）-张三.docx', '协议-张三|V1|V2'],
  ['合同（我方）V1.docx', '合同（对方）V2.docx', '合同|（我方）V1|（对方）V2'],
  ['合作协议-第一轮.docx', '合作协议-第三轮.docx', '合作协议|第一轮|第三轮'],
  ['采购框架协议.docx', '采购框架协议-改.docx', 'null'],
  ['a.docx', 'b.docx', 'null'],
];
let bad = 0;
for (const [a, b, want] of cases) { const p = pairName(a, b), got = p ? `${p.common}|${p.a}|${p.b}` : 'null'; if (got !== want) { bad++; console.log('FAIL', a, b, got, '应为', want); } }
console.log(bad ? `${bad} 项没过` : `pairName ${cases.length} 项通过`); process.exit(bad ? 1 : 0);
