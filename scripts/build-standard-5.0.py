# 一次性脚本：从 docs/archive/design-standard-4.4.md 和 docs/AUDIT-STANDARD-5.0.md 拼出规范 5.0（2026-11-12）。之后直接改 docs/design-standard.md，不再运行。
import re,sys
root=sys.argv[1]
L=open(root+'/docs/archive/design-standard-4.4.md',encoding='utf8').read().split('\n')
def rng(a,b): return '\n'.join(L[a-1:b-1]).strip('\n')   # lines a..b-1 (1-based)
ver_inner=re.compile(r'（([^（）]*)）')
def strip_ver(text):
    def f(m):
        inner=m.group(1)
        c=re.sub(r'\d+\.\d+(\.\d+)?(-beta\.\d+)?|Figma|方案|「[^」]*」|[A-Z]\d+[a-z]?(\s*[–-]\s*[A-Z]?\d+)?|起|新增|补充|版|组件|[、，,·/：:\s]|和|与|以前|规范|生效|从','',inner)
        return '' if c=='' else m.group(0)
    return ver_inner.sub(f,text)
def body(a,b,drop_head=True):
    t=rng(a+1 if drop_head else a,b)
    return strip_ver(t).strip('\n')
def H(level,title): return '#'*level+' '+title
out=[]
A=out.append
A('# DocDiff 设计规范')
A('')
A('**版本 5.0。** 随 DocDiff 2.0。5.0 把 1.8 以来按版本追加的规则全部并回对应话题，正文不再标版本；补「平台」一章；「组件」一章每个组件一节，和 Figma 组件页一一对应（逐个核对过 Figma 和代码）。规则的来历见文末「版本记录」，更早的全文见 `docs/archive/design-standard-4.4.md`。')
A('')
A(strip_ver(rng(10,11)))   # tokens 段
A('')
A('**怎么读。** 第 1 章是原则，第 2 章是所有界面共用的基础，第 3 章是 Mac / Windows 的差别，第 4 章按页面讲布局，第 5 章是组件，第 6 章是跨组件的流程，第 7 章是文字，第 8 章是品牌，第 9 章是怎么保证这些规则被遵守。')
A('')
# 1
A(H(2,'1 定位与原则')); A('')
A(H(3,'定位：友好的外壳，严谨的纸面')); A(body(11,19)); A('')
A(H(3,'五条原则')); A(body(19,27)); A('')
# 2
A(H(2,'2 基础')); A('')
A(H(3,'所有数值只用变量'))
A('- 颜色、字号、间距、圆角、阴影、时长、控件高度只在 `docs/design-tokens.json` 定义一次，`npm run tokens` 写进 `renderer/src/styles.css`；代码只引用变量，用到的变量必须有定义。规范里写变量名，具体数值以 tokens 为准。')
A('- 圆角变量只用 `--radius-*` 一套名字；间距只用 `--space-*`；控件高度只用 `--control-l` / `--control-m` / `--control-s`；字体只用 `--font-ui` / `--font-doc`（等宽字体另有 `--mono`）。')
A('- 字阶的用法：32 首页大标题；22 页面、弹窗标题和完成统计的大数字；20 完成页标题、空状态标题；18 首页卡片标题；15 正文和按钮；14 英文按钮、气泡和偏小的正文；13 次要文字和小按钮；12 标签、计数、说明。')
A('- 圆角的用法：`radius-2xs` 纸上的高亮；`radius-xs` 类型徽章、键帽、复选框；`radius-s` 小标签；`radius-m` 输入框、行、小按钮；`radius-l` 按钮、卡片、纸；`radius-float` 弹出层、审阅栏；`radius-xl` 弹窗、首页放置区；`radius-pill` 胶囊。')
A('- 时长的用法：`dur-hover` 悬停；`dur-press` 按下；`dur-pop` 弹出；`dur-advance` 审阅跳到下一处、开关；`dur-flash` 闪一次；对对动画用 `dur-mascot-*`，完成的瞬间 `dur-moment`，加载 `dur-spin`，循环 `dur-loop`。')
A('- 检查：`check-tokens-usage` 查字号、圆角、时长、间距、控件高度、颜色、未定义变量；`check-native-controls` 查原生控件；`audit-ds` 逐屏量每个能点的元素。例外只有文档排版（纸上的标题字号跟原文档走）、等宽字体、品牌字标、窗口按钮区、“减少动态效果”，在行尾标 `token-exempt`。')
A('')
A(H(3,'颜色')); A(body(27,31)); A('')
A(H(4,'界面色')); A(body(31,50)); A('')
A(H(4,'差异色')); A(body(50,67)); A('')
A(H(4,'已知的品牌例外')); A(body(67,75)); A('')
A(H(3,'字体')); A(body(75,97)); A('')
A('- 字体栈：界面 `--font-ui` = Nunito → 思源黑体 SC → Noto Sans SC → 苹方 → 微软雅黑 → 系统字体；纸面 `--font-doc` = Times New Roman → Songti SC → Noto Serif SC → 宋体 → 系统衬线。纸面只引用这两个变量（纸上的标题用 `--font-ui`），不另写字体栈。')
A('')
A(H(3,'间距与尺寸')); A(body(349,356)); A('')
A(body(623,630)); A('')
A(H(3,'图标')); A(body(107,117)); A('')
A(H(4,'图标库')); A(body(255,266)); A('')
A(H(3,'无障碍'))
nb=[l for l in body(378,389).split('\n') if not l.startswith('- 比较页双栏总宽') and not l.startswith('- 放置区、卡片两列')]
A('\n'.join(nb)); A('')
# 3 platform
A(H(2,'3 平台')); A('')
A('DocDiff 在 macOS 和 Windows（以及 Linux）上是同一套界面。只有下面这些地方按平台不同；没写在这里的，两个平台必须一样。代码里平台差异集中在 `lib/platform.ts`（`data-platform` = mac / win / linux，`data-chrome` = mac / overlay / system）。')
A('')
A(H(3,'窗口按钮区'))
A('- macOS：隐藏标题栏，红绿灯在左上角（位置 20, 20）。侧栏展开时侧栏标题行左边留 96，收起时工具栏左边留 84，首页顶栏左边至少留 92；全屏时红绿灯隐藏，这些留白都去掉。')
A('- Windows 11 / Linux：隐藏标题栏，系统按钮覆盖在右上角（overlay），工具栏和首页顶栏右边留 150，覆盖层颜色跟着浅色 / 深色。')
A('- Windows 10：用系统标题栏（system），界面不留按钮区。')
A('- 窗口按钮区不压任何内容：侧栏展开、收起、全屏三种状态都要看一遍。')
A('')
A(H(3,'字标的位置'))
A('- 首页顶栏：Windows 字标贴左 32。macOS 字标的左边缘和下面内容（最宽 1080、左右 32）的左边缘对齐，为了离开红绿灯；窗口窄时退到红绿灯右侧（92），不重叠。顶栏高度两个平台一样（56）。')
A('- 比较页侧栏顶部：Windows 字标和收起按钮在同一行；macOS 第一行留给红绿灯，只放收起按钮，字标在第二行。')
A('')
A(H(3,'应用图标'))
A('- macOS 用满版方形图标（`build/icon.png`），由系统裁成圆角；Windows、Linux 用留边的圆角方块（`build/icon-win.png`）。详见第 8 章「标志的版本」。')
A('')
A(H(3,'菜单'))
A('- 两个平台用同一份菜单：文件 / 编辑 / 视图 / 窗口；macOS 前面多一个系统的应用菜单。菜单只放界面里也有的功能，不做只在菜单里的功能。')
A('- 文件菜单最后一项：macOS「关闭窗口」，Windows / Linux「退出」。「重新加载」「开发者工具」只在没打包时出现。')
A('- 菜单文字和界面同一份文案，跟着界面语言切换。')
A('')
A(H(3,'快捷键的写法'))
A('- 两个平台用同一个字母，主修饰键 macOS ⌘、Windows Ctrl（代码里写 `mod`）。例外只有两个：收起侧栏 ⌃⌘S / Ctrl+Alt+S（Ctrl+Shift+S 留给“交换左右”），收起检查器 ⌥⌘I / Ctrl+Alt+I。上一处 / 下一处另有 F7 / Shift+F7。')
A('- 显示：macOS 用符号，按 ⌃⌥⇧⌘ 的顺序连写（⇧⌘O）；Windows 用文字加号连接（Ctrl+Shift+O）。只用 `kbd()` 生成，不手写。')
A('- 单键快捷键（A / R / H / N / U / J / K / ?）两个平台一样，输入框里不触发。')
A('')
A(H(3,'文件对话框'))
A('- 用系统对话框，不自己画。打开文件：筛选第一项「文档」（docx、pdf、txt、md），第二项「所有文件」。保存：带默认文件名，按导出类型筛选。选文件夹：允许新建文件夹。')
A('- 对话框标题交给系统，只有选文件夹时自己写一句说明要选什么。')
A('')
A(H(3,'字体'))
A('- 两个平台用同一个字体栈（见第 2 章「字体」）。Nunito 和思源黑体随应用打包，不依赖系统；中文回退到苹方（macOS）或微软雅黑（Windows）只在打包字体缺字时发生。')
A('')
# 4 layout
A(H(2,'4 布局')); A('')
A(H(3,'空间结构')); A(body(272,283)); A('')
A(H(3,'功能归属')); A(body(283,301)); A('')
A(H(3,'网格与平面')); A(body(301,309)); A(''); A(body(335,349)); A('')
A(H(3,'比较页'))
A(H(4,'侧栏的收起与展开'))
sb=[l for l in body(309,329).split('\n') if not l.startswith('- **窗口按钮区**')]
A('\n'.join(sb)); A('- 窗口按钮区的留白见第 3 章。'); A('')
A(H(4,'页面模式的范围')); A(body(329,335)); A('')
A(H(3,'首页')); A(body(356,365)); A('')
A(H(4,'底部元素的层级和间距')); A(body(365,378)); A('')
A(H(3,'设置'))
st=[l for l in body(630,636).split('\n') if l.startswith('- **设置页**')]
A('\n'.join(st)); A('- 设置左栏页签用 NavItem 的选中态；英文页签用短名（见第 7 章「英文」），不折行。'); A('')
A(H(3,'窄窗口'))
A('- 比较页双栏总宽 ≤ 2 × 860 + 16（栏间距 `space-4`），居中。')
A('- 放置区、卡片两列用 `minmax(0, 1fr)`，长文件名只省略不撑宽；较长的空态提示允许两行。')
A('- 窗口窄于 1180：侧栏默认收起、检查器变抽屉（见「侧栏的收起与展开」）。')
A('')
# 5 components
A(H(2,'5 组件')); A('')
A('每个组件一节，固定写：用途 · 尺寸 · 变体 · 状态 · 可以 / 不可以 · 对照（Figma 组件名、代码里的名字）。组件名以 Figma 为准。')
A('')
A(H(3,'组件总则')); A('')
A('- '+body(605,607).strip())
for l in body(604,623).split('\n'):
    if l.startswith('- '): A(l)
A('- 尺寸只有一种：按钮 L 48 / M 36 / S 30；ⓘ 一个尺寸；类型徽章 20 高；视觉小于 24 的控件用透明扩展区补足 24×24。')
A('')
comp=open(root+'/docs/AUDIT-STANDARD-5.0.md',encoding='utf8').read()
comp=comp.split('\n',4)[4] if comp.startswith('# 第 5 章') else comp
comp=re.sub(r'^> .*\n','',comp,flags=re.M)
def clean5(t):
    out=[];skip=False
    for l in t.split('\n'):
        if re.match(r'^- 核对发现：',l) or re.match(r'^核对：?$',l.strip()): skip=True; continue
        if skip and (re.match(r'^\s+\d+\. ',l) or re.match(r'^\d+\. ',l)): continue
        skip=False
        if '核对：' in l:
            l=re.sub(r'[。；]?\s*核对：.*$','。',l); skip=True
        l=re.sub(r'（Q\d 已选[^）]*）','',l)
        l=re.sub(r'，\*\*5\.0 新增\*\*','',l); l=l.replace('（**5.0 补进 Figma**；','（')
        l=re.sub(r'（ISSUES-2\.0 第 \d 条[^）]*）','',l)
        l=re.sub(r'→ \*\*[^*]*\*\*','',l)
        l=l.replace('。。','。')
        out.append(l)
    return '\n'.join(out)
comp=clean5(comp)
comp=re.sub(r'^### ',r'#### ',comp,flags=re.M)
comp=re.sub(r'^## (5\.\d) ',r'### \1 ',comp,flags=re.M)
A(comp.strip()); A('')
# 6 patterns
A(H(2,'6 模式与流程')); A('')
A(H(3,'检查器和纸面是一体的')); A(body(510,520)); A('')
A(H(3,'反馈状态')); A(body(520,535)); A('')
A(H(3,'危险操作与撤销')); A(body(535,541)); A('')
A(H(3,'保存状态')); A(body(541,547)); A('')
A(H(3,'弹出层、提示与撤销的行为')); A(body(575,582)); A('')
A(H(3,'长列表')); A(body(582,586)); A('')
A(H(3,'查找')); A(body(586,592)); A('')
A(H(3,'换文件')); A(body(592,597)); A('')
A(H(3,'快捷键')); A(body(642,647)); A('')
A(H(3,'格式变化太密')); A(body(647,652)); A('')
A(H(3,'往来稿与模板')); A(body(597,604)); A(''); A(H(4,'演示')); A(body(652,659)); A('')
A(H(3,'审阅稿与定稿')); A(body(661,670)); A('')
A(H(3,'完成页')); A(body(670,678)); A('')
A(H(3,'对方 Word 里的结构性修订')); A(body(678,682)); A('')
A(H(3,'审阅稿没写完')); A(body(682,691)); A('')
A(H(3,'批注')); A(body(691,704)); A('')
# 7 text
A(H(2,'7 文字与命名')); A('')
for (a,b,t) in [(391,404,'标题只有四级'),(404,411,'命名规则'),(411,423,'定名'),(423,434,'术语表'),(434,441,'文案'),(441,449,'说明文字、菜单与提示'),(449,508,'英文')]:
    A(H(3,t)); A(body(a,b)); A('')
# 8 brand
A(H(2,'8 品牌')); A('')
A(body(135,141,drop_head=True)); A('')
br=[(141,154,'标志的构成'),(154,166,'标志的版本'),(166,176,'字标'),(176,182,'留白与最小尺寸'),(182,190,'颜色与背景'),(190,198,'不要'),(266,270,'标志 A')]
for a,b,t in br:
    txt=body(a,b)
    if t=='字标': txt='\n'.join(l for l in txt.split('\n') if not l.startswith('- 首页顶栏的字标左边缘') and not l.startswith('- 侧栏顶部：'))+'\n- 字标在两个平台上的位置见第 3 章。'
    A(H(3,t)); A(txt); A('')
A(H(3,'首页插画')); A(body(121,125)); A(''); A(body(117,121)); A('')
A(H(3,'吉祥物“对对”')); A(body(198,217)); A('')
A(H(4,'出来走走')); A(body(217,245)); A('')
A(H(4,'探头、图鉴、等待、彩蛋')); A(body(245,255)); A('')
A(H(3,'品牌时刻')); A(body(561,575)); A('')
A(H(3,'颜色与触感预算')); A(body(547,561)); A('')
# 9
A(H(2,'9 走查与流程')); A('')
A(body(717,721)); A('')
A(H(3,'规则')); A(body(721,729))
A('- **不再打补丁。** 版更的新规则直接改进对应话题的那一节；不新开“（x.y.z）”小节，正文不写版本号。改了哪一节只记在「版本记录」和 CHANGELOG。新组件按第 5 章的格式加一节，同时进 Figma 组件页，名字两边一样。')
A('- **规范检查。** `npm run check:standard` 查：标题里不能有版本号；第 5 章的组件名在 Figma 组件清单（`docs/figma-components.json`）里都找得到；目录和正文的章节一致。不过就不能发版。')
A('')
A(H(3,'上线前清单')); A(body(729,753))
A('22. `check:standard` 通过；新改的规则写进了对应话题，没有新开版本小节。')
A('')
# 10
A(H(2,'10 版本记录')); A('')
A('- **5.0**（DocDiff 2.0）：按 10 章重排，正文去掉版本号；新增第 3 章「平台」（窗口按钮区、字标位置、菜单、快捷键写法、文件对话框、字体），第 5 章每个组件一节（逐个核对 Figma 和代码，改代码约 30 处、改 Figma 约 40 处，新增 Modal、ChangeMap、LoadingBar 组件）；首页顶栏字标对齐改为只对 macOS；纸面只引用 `--font-doc` / `--font-ui`；新增 `check:standard`。从 5.0 起，每一版写明改了哪些章节。')
A(body(753,769,drop_head=True) if False else rng(754,769).strip('\n'))
txt='\n'.join(out)+'\n'
for a,c in [('（1.9.4，原来写死）','（原来写死在代码里）'),('（操作叫「更改」，1.9.8）','（操作叫「更改」）'),('（1.9.1 的“首页模块色”已去掉）','（不再用模块色）'),('（Checkbox，默认不勾；1.9.4，Figma G6）','（Checkbox，默认不勾）'),('（1.8.1 已有基础）',''),('（1.9 · 标志 A）',''),('#### ChangeMap 差异地图（5.0 补进 Figma）','#### ChangeMap 差异地图')]:
    txt=txt.replace(a,c)
open(root+'/docs/design-standard-5.0.md','w',encoding='utf8').write(txt)
print('lines',len(out))
