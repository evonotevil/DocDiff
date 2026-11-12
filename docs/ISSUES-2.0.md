# 2.0 使用反馈

只记录现状和原因，不出方案；方案见 PLAN-2.0.x.md。

## 1. Windows 首页顶栏的字标也跟着内容左边对齐了（2026-11-12 记录；已修，见 PLAN-2.0）

**使用中遇到的**：1.9.9 里首页顶栏的字标改成和下面模块的左边缘对齐，本意只是 Mac（为了离开红绿灯）；Windows 原来贴着窗口左边（32px）就是合适的，不需要跟着挪。

**现状（读代码确认，未改）**：`styles.css` 里 `.home-top` 的 `padding-left: max(var(--space-8), calc((100% - 1080px) / 2 + var(--space-8)))` 写在通用规则上，两个平台都生效；`[data-platform='mac'] .home-top` 只是把下限从 32 换成 92。设计规范 4.4 和 PLAN-1.9.9 里也写的是“两个平台同一套规则”——当时对齐时按两个平台一起写了，和本意不一致。

## 2. 设计规范越写越像“图纸上的补丁”（2026-11-12 记录；规范 5.0 已解决）

**使用中遇到的**：规范本身好用，但每次版更都在追加这一版的设计，读起来像在设计图纸上打补丁。

**现状（读文件确认，未改）**：`docs/design-standard.md` 4.4 共 768 行，57 个小节标题带“（1.x.x）”。4.0 时按话题并过一次，之后又开始追加：“交互与品牌”里放着查找栏、文件片菜单、表单控件、审阅栏、文件名编辑器等组件规则；“组件”一章只有按版本排的清单，没有每个组件的写法；Mac / Windows 的差异没有专门的章节，散在句子和 CSS 注释里（第 1 条就是这样漏掉的）。Figma 规范页同样有“1.8.1 / 1.9.4 / 1.9.8 新增规则”画板。

## 3. 纸面字体在 CSS 里写了三份，互相不一致（2026-11-12 记录；已修）

**现状（读代码确认，未改）**：`renderer/src/styles.css` 里 `--font-doc` 是 Times New Roman → Songti SC → Noto Serif SC → SimSun → serif；`.doc` 正文没有引用它，另写了一份（Times New Roman、Songti SC、SimSun、宋体、Noto Serif CJK SC、Georgia、serif）；`.doc .blk.h` 标题又写了一份黑体（-apple-system、PingFang SC、Noto Sans SC、Microsoft YaHei），和界面的 `--font-ui`（Nunito 开头）不同。规范“所有数值只用变量”没有覆盖字体栈，`check-tokens-usage` 也不检查。

## 4. 组件库和代码对不齐（2026-11-12 盘点，详见 AUDIT-COMPONENTS-2.0.md）

**现状（只读盘点，未改）**：Figma 组件页 48 个组件集 + 26 个单体组件。代码里约一半没有独立组件，直接写 class 或内联在 App.tsx，名字也和 Figma 不同（TypeBadge = `TypeTag`、InfoTip = `Info`、KeyCap = `Kbd`、FileChip = `FilePill`……）。约 20 个代码里的组件 Figma 没有（各类弹窗本体、批注弹出层和列表、差异清单行、差异地图、设置行 `Opt` 等）；区块标题、文件行等有 3–5 份写法。

## 5. 同一个组件有多份代码（2026-11-12，规范 5.0 对齐时记录）

**现状（读代码确认，未改）**：
- 区块标题：`.sh`（侧栏、检查器）、`.home-sh`（首页卡片）、`.set-sh` + 设置里的 `SH`，样式相近但高度、间距各写一份。
- 图标按钮：`.ibtn` 和 `.btn.plain.icon`，样子一样。
- 文件行 `.file-row` 的结构在 App、DraftChip、Thread 各写一遍；模板 / 往来稿行 `.lib-row` 在四个文件里各写一遍。
- 按钮、审阅栏、工具栏等没有 React 组件，直接写 class 或内联在 App.tsx。
规范 5.0 每个组件只认一种写法；代码合并另外排期。
