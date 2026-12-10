#!/usr/bin/env python3
# 2.0.2：从规范文字和 token 生成设计系统文档站（单个 HTML 文件，不用改手写）。
#   python3 scripts/gen-ds-site.py            → docs/design-system/index.html
# 内容来源：docs/design-standard.md、docs/design-tokens.json、docs/DESIGN-CODE-MAP.md、docs/DESIGN-SYSTEM.md
import json, re, html, os, datetime
import markdown

ROOT = os.path.join(os.path.dirname(__file__), '..')
rd = lambda p: open(os.path.join(ROOT, p), encoding='utf-8').read()
std, ops, cmap = rd('docs/design-standard.md'), rd('docs/DESIGN-SYSTEM.md'), rd('docs/DESIGN-CODE-MAP.md')
tok = json.loads(rd('docs/design-tokens.json'))
ver = re.search(r'\*\*版本 ([\d.]+)', std).group(1)
md = lambda s: markdown.markdown(s, extensions=['tables', 'fenced_code', 'toc'], extension_configs={'toc': {'slugify': lambda v, sep: re.sub(r'[^\w一-鿿-]+', '-', v).strip('-').lower()}})

# 规范按「## 章」拆开，每章一节
chapters = re.split(r'\n(?=## )', std.split('\n', 1)[1])
intro, chs = chapters[0], chapters[1:]
def slug(t): return 'c' + re.match(r'## (\d+)', t).group(1) if re.match(r'## (\d+)', t) else re.sub(r'\W+', '-', t)
nav = [('overview', '概览'), ('tokens', '基础 · token')] + [(slug(c), c.split('\n', 1)[0][3:]) for c in chs if not c.startswith('## 目录')] + [('map', '设计 ↔ 代码'), ('ops', '怎么运作')]

def val(v, mode):
    return v if isinstance(v, str) else v[mode]
groups = {}
for t in tok['color']['tokens']:
    n = t['name']
    g = 'text' if n in ('title', 'eel', 'text-2', 'wolf', 'hare', 'doc-ink', 'on-solid') else 'diff' if n.startswith('diff-') else 'notice' if n.startswith('notice-') else 'badge' if n.startswith('badge-') else 'doc' if n.startswith(('doc-', 'img-chip')) else 'effect' if n.startswith(('shade', 'glint', 'scrim')) else 'brand' if re.match(r'(feather|macaw|bee|fox|beetle|cardinal)', n) else 'text' if n in ('title', 'eel', 'text-2', 'wolf', 'hare', 'doc-ink', 'on-solid') else 'plane'
    groups.setdefault(g, []).append(t)
gname = {'plane': '平面', 'text': '文字', 'brand': '品牌色', 'diff': '差异', 'notice': '提示条', 'badge': '类型徽章', 'doc': '纸面', 'effect': '阴影与高光'}
sw = []
for g in ['plane', 'text', 'brand', 'diff', 'notice', 'badge', 'doc', 'effect']:
    cells = ''.join(f'<div class="sw" title="{html.escape(t.get("usage", ""))}"><i style="--l:{val(t["value"], "light")};--d:{val(t["value"], "dark")}"></i><b>{t["name"]}</b><code class="l">{val(t["value"], "light")}</code><code class="d">{val(t["value"], "dark")}</code><span>{html.escape(t.get("usage", ""))}</span></div>' for t in groups.get(g, []))
    sw.append(f'<h3>{gname[g]} <small>{len(groups.get(g, []))}</small></h3><div class="sws">{cells}</div>')
def scale(key, title, unit_vis):
    rows = ''.join(f'<tr><td><code>{t["name"]}</code></td><td class="num">{t["value"]}</td><td>{unit_vis(t)}</td><td>{html.escape(t.get("usage", ""))}</td></tr>' for t in tok[key]['tokens'])
    return f'<h3>{title} <small>{len(tok[key]["tokens"])}</small></h3><div class="scroll"><table class="stack"><thead><tr><th>名字</th><th>值</th><th>示意</th><th>用在哪</th></tr></thead><tbody>{rows}</tbody></table></div>'
px = lambda t: float(re.sub(r'[^\d.]', '', t['value']) or 0)
bar = lambda t: f'<span class="bar" style="width:{min(px(t), 240)}px"></span>'
rad = lambda t: f'<span class="rad" style="border-radius:{t["value"]}"></span>'
ms = lambda t: f'<span class="bar ms" style="width:{min(px(t) / 15, 240)}px"></span>'
tokens_html = ''.join(sw) + scale('spacing', '间距', bar) + scale('radius', '圆角', rad) + scale('size', '尺寸', bar) + scale('duration', '时长', ms)
ncolor = len(tok['color']['tokens']); nall = ncolor + sum(len(tok[k]['tokens']) for k in ['spacing', 'radius', 'size', 'duration'])
mapped = cmap.split('\n\n', 2)[-1]
body = ''.join(f'<section id="{slug(c)}" class="ch">{md(c)}</section>' for c in chs if not c.startswith('## 目录')).replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')
today = datetime.date.today().isoformat()
page = f'''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DocDiff 设计系统 {ver}</title>
<meta name="claude:search" content="DocDiff 桌面比对工具的设计系统文档站：设计规范 {ver} 全文、全部颜色和尺寸 token 的色板（浅色和深色）、Figma 组件与代码的对照表、以及维护流程。左侧是章节导航，右侧是可阅读的规范正文和表格，类似一个组件库文档网站。">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;800;900&family=Noto+Serif+SC:wght@400;700&display=swap" rel="stylesheet">
<style>
/* VOICE: DocDiff 自己的口吻——友好的外壳，严谨的纸面。IDEA: 一本装订好的规范手册，侧栏是书签。PICTURE: 第一屏是 token 色板墙。COLOUR: DocDiff 的 Feather 绿 / Macaw 蓝 / Swan 边框。TYPE: Nunito + 宋体正文。LAYOUT: 左侧固定章节，右侧阅读栏 ≤ 860。 */
:root{{color-scheme:light dark;--bg:light-dark(#f7f7f7,#1a262c);--surface:light-dark(#fff,#131f24);--ink:light-dark(#4b4b4b,#dce6ec);--title:light-dark(#3c3c3c,#f1f7fb);--muted:light-dark(#6f6f6f,#a6b6bf);--swan:light-dark(#e5e5e5,#37464f);--feather:#58cc02;--feather-lip:#58a700;--macaw:#1cb0f6;--macaw-ink:light-dark(#0c6fa6,#49c0f8);--tint:light-dark(#ddf4ff,#16384a)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}
*{{box-sizing:border-box;min-width:0}}html{{scroll-padding-top:24px}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.65 Nunito,"PingFang SC","Microsoft YaHei",sans-serif;overflow-x:clip}}
@media (prefers-reduced-motion:reduce){{*,*::before,*::after{{animation:none!important;transition:none!important}}}}
</style></head><body>
<style>
.wrap{{display:grid;grid-template-columns:260px minmax(0,1fr);min-height:100vh}}
nav{{position:sticky;top:0;height:100vh;overflow:auto;padding:24px 16px;border-right:2px solid var(--swan);background:var(--bg)}}
nav .brand{{display:flex;align-items:center;gap:10px;font-weight:900;font-size:20px;color:var(--title);margin:0 8px 4px}}
nav .brand i{{width:28px;height:28px;border-radius:8px;background:var(--feather);box-shadow:inset 0 -4px var(--feather-lip)}}
nav .v{{margin:0 8px 20px;color:var(--muted);font-size:13px;font-weight:800}}
nav a{{display:block;padding:8px 12px;border-radius:12px;color:var(--ink);text-decoration:none;font-weight:800;font-size:14px}}
nav a:hover{{background:light-dark(#efefef,#22323a)}}nav a.on{{background:var(--surface);box-shadow:0 0 0 2px var(--swan) inset;color:var(--macaw-ink)}}
main{{padding:40px clamp(16px,4vw,56px) 96px;max-width:1040px}}
h1{{font-size:44px;line-height:1.05;font-weight:900;color:var(--title);margin:0 0 12px;text-wrap:balance}}
h2{{font-size:28px;font-weight:900;color:var(--title);margin:56px 0 12px;padding-top:8px;border-top:2px solid var(--swan)}}
h3{{font-size:18px;font-weight:900;color:var(--title);margin:28px 0 10px}}h3 small{{color:var(--muted);font-weight:800;font-size:13px;margin-left:6px}}
h4{{font-size:15px;font-weight:900;color:var(--title)}}
p,li{{max-width:70ch}}a{{color:var(--macaw-ink)}}code{{font:13px/1.4 ui-monospace,Menlo,monospace;background:light-dark(#efefef,#22323a);padding:1px 5px;border-radius:6px;overflow-wrap:anywhere}}
table{{border-collapse:collapse;width:100%;font-size:14px;background:var(--surface);border-radius:12px;overflow:hidden;box-shadow:0 0 0 2px var(--swan)}}
th,td{{text-align:left;padding:8px 12px;border-bottom:1px solid var(--swan);vertical-align:top}}th{{font-weight:900;color:var(--title);background:light-dark(#fafafa,#1a262c)}}
td.num{{text-align:right;white-space:nowrap}}.scroll{{overflow-x:auto}}
.lead{{font-size:18px;color:var(--muted);max-width:62ch}}
.stats{{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:24px 0}}
.stat{{background:var(--surface);border-radius:16px;box-shadow:0 0 0 2px var(--swan) inset,0 4px 0 var(--swan);padding:16px}}
.stat b{{display:block;font-size:32px;font-weight:900;color:var(--title);line-height:1.1}}.stat span{{font-size:13px;font-weight:800;color:var(--muted)}}
.mode{{display:inline-flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface);box-shadow:0 0 0 2px var(--swan) inset;margin:8px 0 4px}}
.mode button{{font:800 14px Nunito,sans-serif;border:0;background:none;color:var(--ink);padding:8px 14px;border-radius:10px;cursor:pointer;min-height:36px}}
.mode button[aria-pressed=true]{{background:var(--tint);color:var(--macaw-ink)}}
.mode button:focus-visible,nav a:focus-visible{{outline:3px solid var(--macaw);outline-offset:2px}}
.sws{{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}}
.sw{{background:var(--surface);border-radius:12px;box-shadow:0 0 0 2px var(--swan) inset;padding:10px;display:grid;grid-template-columns:44px 1fr;gap:2px 10px;font-size:12px}}
.sw i{{grid-row:span 3;width:44px;height:44px;border-radius:10px;background:var(--l);box-shadow:0 0 0 1px rgba(0,0,0,.08) inset}}
.sw b{{font-size:13px;color:var(--title)}}.sw code{{background:none;padding:0;color:var(--muted)}}.sw .d{{display:none}}
.sw span{{grid-column:1/-1;color:var(--muted);line-height:1.45;margin-top:6px}}
body.dk .sw i{{background:var(--d)}}body.dk .sw .l{{display:none}}body.dk .sw .d{{display:inline}}
.bar{{display:inline-block;height:10px;border-radius:999px;background:var(--macaw)}}.bar.ms{{background:var(--feather)}}
.rad{{display:inline-block;width:40px;height:28px;background:var(--tint);box-shadow:0 0 0 2px var(--macaw) inset}}
.ch img{{max-width:100%}} blockquote{{margin:0;padding:8px 16px;border-left:4px solid var(--swan);color:var(--muted)}}
.ch pre{{background:var(--surface);padding:12px;border-radius:12px;box-shadow:0 0 0 2px var(--swan) inset;overflow:auto}}
footer{{margin-top:64px;color:var(--muted);font-size:13px}}
@media(max-width:900px){{.wrap{{grid-template-columns:1fr}}nav{{position:static;height:auto;display:flex;flex-wrap:wrap;gap:4px;border-right:0;border-bottom:2px solid var(--swan)}}nav .brand,nav .v{{width:100%}}h1{{font-size:34px}}}}
@media(max-width:600px){{table{{font-size:13px}}.stack thead{{display:none}}.stack tr{{display:grid;padding-block:10px}}.stack td{{display:flow-root;border:0;padding:3px 12px;padding-inline-start:8em;text-align:start}}.stack td::before{{content:attr(data-l);float:inline-start;width:7.5em;margin-inline-start:-8em;font-weight:800;color:var(--muted)}}.stack td:empty{{display:none}}}}
</style>
<div class="wrap">
<nav aria-label="章节"><div class="brand"><i aria-hidden="true"></i>DocDiff 设计系统</div><div class="v">规范 {ver} · 生成于 {today}</div>
{''.join(f'<a href="#{i}">{html.escape(t)}</a>' for i, t in nav)}
</nav>
<main>
<section id="overview">
<h1>DocDiff 设计系统 {ver}</h1>
<p class="lead">友好的外壳，严谨的纸面。这里是规范全文、全部 token、组件和代码的对照，以及这套系统怎么维护。内容由 <code>scripts/gen-ds-site.py</code> 从代码库里的文件生成，规范文字和 Figma 不一致时以规范文字为准。</p>
<div class="stats"><div class="stat"><b>{nall}</b><span>token（颜色 {ncolor}）</span></div><div class="stat"><b>2</b><span>主题：浅色 / 深色</span></div><div class="stat"><b>78</b><span>Figma 组件，全部写了代码位置</span></div><div class="stat"><b>10</b><span>章规范</span></div></div>
{md(intro)}
</section>
<section id="tokens"><h2>基础 · token</h2>
<p>唯一来源 <code>docs/design-tokens.json</code>。代码由 <code>npm run tokens</code> 生成，Figma 变量用 <code>npm run tokens:figma</code> 比对。色块悬停看用途。</p>
<div class="mode" role="group" aria-label="主题"><button type="button" id="mL" aria-pressed="true">浅色</button><button type="button" id="mD" aria-pressed="false">深色</button></div>
{tokens_html}
</section>
{body}
<section id="map" class="ch"><h2>设计 ↔ 代码</h2><div class="scroll">{md(mapped).replace('<table>', '<table class="stack">')}</div></section>
<section id="ops" class="ch">{md(ops.split(chr(10), 1)[1]).replace('<h2', '<h3').replace('</h2>', '</h3>')}</section>
<footer>DocDiff 设计系统 {ver} · 由 scripts/gen-ds-site.py 生成 · Figma「DocDiff 设计规范」</footer>
</main></div>
<script>
{{const mL=document.getElementById('mL'),mD=document.getElementById('mD');
const set=d=>{{document.body.classList.toggle('dk',d);mL.setAttribute('aria-pressed',String(!d));mD.setAttribute('aria-pressed',String(d));}};
mL.addEventListener('click',()=>set(false));mD.addEventListener('click',()=>set(true));
const links=[...document.querySelectorAll('nav a')];const io=new IntersectionObserver(es=>{{for(const e of es)if(e.isIntersecting){{links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));}}}},{{rootMargin:'0px 0px -70% 0px'}});
document.querySelectorAll('main > section').forEach(s=>io.observe(s));
for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}
</script>
</body></html>'''
out = os.path.join(ROOT, 'docs/design-system/index.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(page)
print(out, len(page))
